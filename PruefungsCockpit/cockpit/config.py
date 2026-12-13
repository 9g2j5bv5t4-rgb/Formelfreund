"""Paths and settings.

Everything personal (materials folder, backup folder, access token) lives in
``<data_dir>/config.json`` on the local machine, never in the repository.
"""

from __future__ import annotations

import json
import os
import platform
import secrets
from dataclasses import asdict, dataclass, field
from pathlib import Path

HOME = Path.home()
ICLOUD = HOME / "Library" / "Mobile Documents" / "com~apple~CloudDocs"


def _default_data_dir() -> Path:
    if env := os.environ.get("COCKPIT_DATA_DIR"):
        return Path(env).expanduser()
    if platform.system() == "Darwin":
        return HOME / "Library" / "Application Support" / "PruefungsCockpit"
    return HOME / ".local" / "share" / "pruefungscockpit"


DATA_DIR = _default_data_dir()
CONFIG_PATH = DATA_DIR / "config.json"


@dataclass
class Settings:
    # Root folder with one sub-folder per course (read only, never modified).
    materials_root: str = str(ICLOUD / "Persönlich" / "Semester 1")
    # Daily backups of the database go here (may be in iCloud).
    backup_dir: str = str(ICLOUD / "Persönlich" / "Prüfungs-Cockpit Backups")
    backup_keep: int = 21
    # Token for access from other devices (iPad). Local requests need none.
    access_token: str = field(default_factory=lambda: secrets.token_urlsafe(12))
    display_name: str = ""  # used in the greeting
    host: str = "0.0.0.0"
    port: int = 8765
    # Folder names that are skipped while indexing (case-insensitive).
    ignore_dirs: list[str] = field(default_factory=lambda: [".git", "node_modules", "__pycache__", ".Trash"])

    @property
    def db_path(self) -> Path:
        return DATA_DIR / "cockpit.sqlite"

    @property
    def app_files_dir(self) -> Path:
        """Files added through the app (uploads, generated material)."""
        return DATA_DIR / "files"


def load_settings() -> Settings:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    s = Settings()
    if CONFIG_PATH.exists():
        raw = json.loads(CONFIG_PATH.read_text("utf-8"))
        for k, v in raw.items():
            if hasattr(s, k):
                setattr(s, k, v)
    if env := os.environ.get("COCKPIT_MATERIALS"):
        s.materials_root = env
    if env := os.environ.get("COCKPIT_BACKUP_DIR"):
        s.backup_dir = env
    save_settings(s)  # persists a generated token on first run
    return s


def save_settings(s: Settings) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    CONFIG_PATH.write_text(json.dumps(asdict(s), indent=2, ensure_ascii=False), "utf-8")


settings = load_settings()
