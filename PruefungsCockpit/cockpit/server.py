"""HTTP server: JSON API (generic operations), file streaming and the web UI."""

from __future__ import annotations

import mimetypes
import secrets
import shutil
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from . import db, ops
from .config import settings
from .services import library, system

STATIC = Path(__file__).parent / "static"
LOCAL_HOSTS = {"127.0.0.1", "::1", "localhost", "testclient"}
COOKIE = "cockpit_token"



@asynccontextmanager
async def lifespan(_app: FastAPI):
    db.init_db()
    library.reindex(background=True)
    system.start_backup_loop()
    yield


app = FastAPI(title="Prüfungs-Cockpit", version="0.1.0", docs_url="/api/docs", openapi_url="/api/openapi.json",
              lifespan=lifespan)


# -- access control: local requests are trusted, other devices need the token -----------------
def _authorised(request: Request) -> bool:
    host = request.client.host if request.client else ""
    if host in LOCAL_HOSTS:
        return True
    token = settings.access_token
    supplied = request.cookies.get(COOKIE) or request.query_params.get("token") or ""
    auth = request.headers.get("authorization", "")
    if auth.lower().startswith("bearer "):
        supplied = auth[7:]
    return bool(token) and secrets.compare_digest(supplied, token)


@app.middleware("http")
async def _auth(request: Request, call_next):
    path = request.url.path
    if path.startswith(("/static/", "/manifest.webmanifest", "/login")) or _authorised(request):
        response = await call_next(request)
        if request.query_params.get("token") and _authorised(request):
            response.set_cookie(COOKIE, request.query_params["token"], max_age=60 * 60 * 24 * 365, httponly=True,
                                samesite="lax")
        return response
    if path.startswith("/api/"):
        return JSONResponse({"error": "Nicht angemeldet."}, status_code=401)
    return RedirectResponse("/login")


@app.get("/login", response_class=HTMLResponse)
def login_page() -> str:
    return (STATIC / "login.html").read_text("utf-8")


@app.post("/login")
def login(token: str = Form(...)):
    if not secrets.compare_digest(token.strip(), settings.access_token):
        return RedirectResponse("/login?error=1", status_code=303)
    r = RedirectResponse("/", status_code=303)
    r.set_cookie(COOKIE, token.strip(), max_age=60 * 60 * 24 * 365, httponly=True, samesite="lax")
    return r


# -- operations ------------------------------------------------------------------
@app.get("/api/ops")
def list_ops():
    return ops.catalog()


@app.post("/api/ops/{name}")
async def call_op(name: str, request: Request):
    try:
        body = await request.json() if (await request.body()) else {}
    except ValueError:
        return JSONResponse({"error": "Ungültiges JSON."}, status_code=400)
    actor = request.headers.get("x-cockpit-actor", "app")
    try:
        from starlette.concurrency import run_in_threadpool

        result = await run_in_threadpool(ops.call, name, body, actor)
    except ops.OpError as e:
        return JSONResponse({"error": str(e)}, status_code=400)
    return {"result": result}


# -- files -------------------------------------------------------------------------
@app.get("/api/files/{file_id}/raw")
def raw_file(file_id: int):
    f = library.get_file(file_id)
    p = Path(f["path"])
    if not p.exists():
        return JSONResponse({"error": "Datei nicht gefunden (evtl. noch nicht aus iCloud geladen)."}, status_code=404)
    media = mimetypes.guess_type(p.name)[0] or "application/octet-stream"
    if p.suffix.lower() in library.TEXT_EXT:
        media = "text/plain; charset=utf-8"
    return FileResponse(p, media_type=media, content_disposition_type="inline", filename=p.name)


@app.post("/api/files/upload")
async def upload(file: UploadFile = File(...), course_id: str = Form(""), kind: str = Form(""), folder: str = Form("")):
    tmpdir = Path(tempfile.mkdtemp())
    tmp = tmpdir / Path(file.filename or "upload").name
    with tmp.open("wb") as fh:
        shutil.copyfileobj(file.file, fh)
    try:
        res = ops.call("library.add_file", {"name": tmp.name, "course_id": course_id or None, "kind": kind or None,
                                            "folder": folder, "source_path": str(tmp)})
    except ops.OpError as e:
        return JSONResponse({"error": str(e)}, status_code=400)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    return {"result": res}


# -- UI ------------------------------------------------------------------------------
app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.get("/manifest.webmanifest")
def manifest():
    return FileResponse(STATIC / "manifest.webmanifest", media_type="application/manifest+json")


@app.get("/{path:path}", response_class=HTMLResponse)
def spa(path: str) -> str:  # client-side routing
    return (STATIC / "index.html").read_text("utf-8")
