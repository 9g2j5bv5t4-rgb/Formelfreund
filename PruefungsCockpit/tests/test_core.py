from cockpit import ops
from cockpit.services.library import classify


def call(_op, **kw):
    return ops.call(_op, kw, actor="cli")


def test_classify():
    assert classify("A&D/Übungsblätter/Woche 3/Musterlösung 15.10.26.pdf")["kind"] == "solution"
    assert classify("A&D/Übungsblätter/Woche 3/eigene Lösung 12.10.26.pdf")["kind"] == "own_solution"
    assert classify("A&D/Übungsblätter/Woche 3/Übungsblatt 2.pdf") | {} == {
        **classify("A&D/Übungsblätter/Woche 3/Übungsblatt 2.pdf"), "kind": "exercise", "week": 3, "sheet": 2}
    c = classify("DM/Altklausuren/Altklausur HS23 Loesung.pdf")
    assert (c["kind"], c["semester"], c["year"]) == ("exam_solution", "HS", 2023)
    assert classify("DM/Altklausuren/Altklausur FS24.pdf")["kind"] == "exam"
    assert classify("LA/Moodle/Feedback Serie 4.pdf")["kind"] == "feedback"


def test_index_search_and_links(materials):
    stats = call("library.reindex", background=False)
    assert stats["new"] == 6 and not stats["errors"]
    files = {f["name"]: f for f in call("library.list_files")}
    sheet = call("library.get_file", id=files["Übungsblatt 2.pdf"]["id"])
    assert {a["link_kind"] for a in sheet["answers"]} == {"solution", "own_solution"}
    exam = call("library.get_file", id=files["Altklausur FS24.pdf"]["id"])
    assert [a["name"] for a in exam["answers"]] == ["Altklausur FS24 Lösung.pdf"]  # not paired with HS23
    hits = call("library.search", query="induktion")
    assert {h["name"] for h in hits} >= {"Übungsblatt 2.pdf", "Musterlösung 15.10.26.pdf"}
    # manual metadata survives re-indexing
    call("library.update_file", id=sheet["id"], tags=["Induktion"])
    call("library.reindex", background=False, full=True)
    assert call("library.get_file", id=sheet["id"])["tags"] == ["Induktion"]


def test_originals_cannot_be_deleted(materials):
    f = call("library.list_files")[0]
    try:
        call("library.delete_file", id=f["id"])
        assert False, "should refuse"
    except ops.OpError:
        pass


def test_add_and_delete_app_file(materials):
    f = call("library.add_file", name="Notiz.md", course_id="linalg", content_text="$\\det A$ Eigenwert")
    assert f["origin"] == "app" and f["course_id"] == "linalg"
    assert call("library.search", query="Eigenwert")[0]["file_id"] == f["id"]
    call("library.delete_file", id=f["id"])


def test_free_day_and_undo():
    call("planner.add_block", date="2027-01-04", start="09:00", end="11:00", course_id="ad", title="AVL")
    call("planner.add_block", date="2027-01-04", start="13:00", end="14:00", course_id="linalg", title="Gauss")
    call("planner.add_block", date="2027-01-06", start="14:00", end="17:00", activity="buffer")
    preview = call("planner.free_day", date="2027-01-04")
    assert not preview["applied"]
    moves = {m["title"]: m for m in preview["moves"]}
    assert moves["AVL"]["via"] == "buffer" and moves["AVL"]["to"].startswith("2027-01-06 14:00")
    assert moves["Gauss"]["via"] == "buffer" and moves["Gauss"]["to"].startswith("2027-01-06 16:00")
    call("planner.free_day", date="2027-01-04", apply=True)
    assert call("planner.day", date="2027-01-04")["kind"] == "free"
    assert call("planner.day", date="2027-01-04")["blocks"] == []
    jan6 = call("planner.day", date="2027-01-06")["blocks"]
    assert [b["title"] for b in jan6] == ["AVL", "Gauss"]  # buffer used up completely
    call("system.undo")
    day = call("planner.day", date="2027-01-04")
    assert day["kind"] == "study" and len(day["blocks"]) == 2


def test_never_after_exam():
    # A&D exam is 2027-02-03: a block on 2027-02-02 with no room before the exam goes to the backlog
    for d in ("2027-02-02",):
        call("planner.set_day", date=d, start="09:00", end="10:00")
    call("planner.add_block", date="2027-02-02", start="09:00", end="10:00", course_id="ad", title="Letzte Wiederholung")
    res = call("planner.free_day", date="2027-02-02")
    assert res["moves"][0]["action"] == "backlog"


def test_schedule_todo_finds_gap():
    t = call("planner.add_todo", title="DP-Aufgaben", course_id="ad", est_min=90)
    call("planner.add_block", date="2027-01-11", start="08:30", end="10:00", course_id="ad")
    b = call("planner.schedule_todo", todo_id=t["id"], date="2027-01-11")
    assert (b["start"], b["end"]) == ("10:00", "11:30")
    call("planner.toggle_block", id=b["id"])
    assert call("planner.list_todos", include_done=True)[-1]["done"] == 1


def test_validation():
    for bad in (dict(date="2027-01-12", start="10:00", end="09:00"), dict(date="2027-13-01", start="09:00", end="10:00"),
                dict(date="2027-01-12", start="09:00", end="10:00", course_id="xyz")):
        try:
            call("planner.add_block", **bad)
            assert False
        except ops.OpError:
            pass


def test_readonly_query_and_catalog():
    assert call("system.query", sql="select count(*) as n from courses")["rows"][0]["n"] == 4
    try:
        call("system.query", sql="delete from courses")
        assert False
    except ops.OpError:
        pass
    names = {o["name"] for o in ops.catalog()}
    assert {"planner.free_day", "library.search", "system.undo"} <= names


def test_http_api():
    from fastapi.testclient import TestClient

    from cockpit.server import app

    with TestClient(app) as c:
        r = c.post("/api/ops/overview.dashboard", json={"today": "2026-12-20"})
        assert r.status_code == 200 and r.json()["result"]["phase"]["name"] == "Lernphase"
        assert c.post("/api/ops/nope", json={}).status_code == 400
        assert "<div id=\"app\">" in c.get("/planer").text


def test_backup():
    res = call("system.backup")
    assert res["path"].endswith(".sqlite")
