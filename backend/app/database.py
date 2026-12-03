"""Database connection and schema management for the travel management API."""

from contextlib import contextmanager
import os
from pathlib import Path
import sqlite3
from typing import Iterator


DEFAULT_DB_PATH = str(Path(__file__).resolve().parent.parent / "travel_management.db")


def get_db_path() -> str:
    """Return the configured SQLite database path."""
    return os.environ.get("TRAVEL_DB_PATH", DEFAULT_DB_PATH)


@contextmanager
def get_connection(db_path: str | None = None) -> Iterator[sqlite3.Connection]:
    """Yield a SQLite connection with row access by column name and foreign keys enabled."""
    path = db_path or get_db_path()
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS travel_policies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    tier TEXT NOT NULL DEFAULT 'standard',
    max_lodging_per_night REAL NOT NULL DEFAULT 220.0,
    max_daily_dining REAL NOT NULL DEFAULT 85.0,
    max_trip_budget REAL NOT NULL DEFAULT 5000.0,
    require_preapproval INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    destination TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT '',
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'planning',
    budget REAL NOT NULL DEFAULT 0.0,
    currency TEXT NOT NULL DEFAULT 'USD',
    travelers_count INTEGER NOT NULL DEFAULT 1,
    policy_id INTEGER,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (policy_id) REFERENCES travel_policies(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS itinerary_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    day_date TEXT NOT NULL,
    start_time TEXT NOT NULL DEFAULT '09:00',
    end_time TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'activity',
    location TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    booking_type TEXT NOT NULL DEFAULT 'flight',
    provider TEXT NOT NULL,
    reference_code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'confirmed',
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    cost REAL NOT NULL DEFAULT 0.0,
    notes TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    description TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0.0,
    expense_date TEXT NOT NULL,
    paid_by TEXT NOT NULL DEFAULT 'Demo Traveler',
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS checklist_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    is_completed INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trip_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    author TEXT NOT NULL DEFAULT 'Demo Coordinator',
    tag TEXT NOT NULL DEFAULT 'general',
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS travelers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Demo Traveler',
    email TEXT NOT NULL DEFAULT '',
    city_label TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS destination_guides (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    region TEXT NOT NULL DEFAULT '',
    best_season TEXT NOT NULL DEFAULT '',
    suggested_days INTEGER NOT NULL DEFAULT 5,
    estimated_daily_budget REAL NOT NULL DEFAULT 240.0,
    currency TEXT NOT NULL DEFAULT 'USD',
    transit_tips TEXT NOT NULL DEFAULT '',
    highlights TEXT NOT NULL DEFAULT '',
    sample_packing TEXT NOT NULL DEFAULT ''
);
"""


def init_db(db_path: str | None = None) -> None:
    """Create database tables if they do not already exist and ensure schema migrations."""
    with get_connection(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
        cols = [row["name"] for row in conn.execute("PRAGMA table_info(trips)").fetchall()]
        if "policy_id" not in cols:
            conn.execute("ALTER TABLE trips ADD COLUMN policy_id INTEGER")
