import os
import sys
import tempfile
import unicodedata
from pathlib import Path

import pytest

_tmp = Path(tempfile.mkdtemp(prefix="cockpit-test-"))
os.environ["COCKPIT_DATA_DIR"] = str(_tmp / "data")
os.environ["COCKPIT_MATERIALS"] = str(_tmp / "mat")
os.environ["COCKPIT_BACKUP_DIR"] = str(_tmp / "backup")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def _pdf(root: Path, rel: str, pages: list[str]) -> None:
    import pymupdf

    p = root / unicodedata.normalize("NFD", rel)  # macOS stores names decomposed
    p.parent.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open()
    for text in pages:
        doc.new_page().insert_text((72, 72), text)
    doc.save(p)


@pytest.fixture(scope="session")
def materials():
    root = _tmp / "mat"
    a = "Algorithmen und Datenstrukturen/Übungsblätter/Woche 3"
    _pdf(root, f"{a}/Übungsblatt 2.pdf", ["Aufgabe 1: Induktion"])
    _pdf(root, f"{a}/eigene Lösung 12.10.26.pdf", ["meine Lösung"])
    _pdf(root, f"{a}/Musterlösung 15.10.26.pdf", ["Induktionsanfang"])
    _pdf(root, "Diskrete Mathematik/Altklausuren/Altklausur FS24.pdf", ["Invarianten"])
    _pdf(root, "Diskrete Mathematik/Altklausuren/Altklausur FS24 Lösung.pdf", ["Lösung"])
    _pdf(root, "Diskrete Mathematik/Altklausuren/Altklausur HS23.pdf", ["Graphen"])
    return root
