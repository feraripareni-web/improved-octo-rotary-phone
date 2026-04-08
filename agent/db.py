import json
import time
from pathlib import Path

import aiosqlite

DB_PATH = Path(__file__).resolve().parent / "snowball.db"


async def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created REAL NOT NULL
            )
            """
        )
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS portfolio_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                kind TEXT NOT NULL,
                payload TEXT NOT NULL,
                created REAL NOT NULL
            )
            """
        )
        await db.commit()


async def log_message(session_id: str, role: str, content: str) -> None:
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT INTO chat_history (session_id, role, content, created) VALUES (?, ?, ?, ?)",
            (session_id, role, content, time.time()),
        )
        await db.commit()


async def log_event(kind: str, payload: dict) -> None:
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT INTO portfolio_events (kind, payload, created) VALUES (?, ?, ?)",
            (kind, json.dumps(payload), time.time()),
        )
        await db.commit()
