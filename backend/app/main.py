"""FastAPI application for AtlasTrail Travel Management."""

from contextlib import asynccontextmanager
from datetime import date, timedelta
import os
import sqlite3
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware

from .database import get_connection, init_db
from .schemas import (
    AnalyticsSummary,
    Booking,
    BookingCreate,
    BookingUpdate,
    ChecklistItem,
    ChecklistItemCreate,
    ChecklistItemUpdate,
    CurrencyConversionResult,
    DashboardStats,
    DestinationGuide,
    DestinationGuideCreate,
    Expense,
    ExpenseCreate,
    ExpenseUpdate,
    ItineraryItem,
    ItineraryItemCreate,
    ItineraryItemUpdate,
    TravelPolicy,
    TravelPolicyCreate,
    TravelPolicyUpdate,
    Traveler,
    TravelerCreate,
    TripCloneRequest,
    TripCreate,
    TripDetail,
    TripNote,
    TripNoteCreate,
    TripStatus,
    TripSummary,
    TripUpdate,
)
from .seed import seed_demo_data
from .services.analytics import build_analytics_summary, evaluate_policy_compliance
from .services.currency import convert_currency
from .services.export_service import export_expenses_csv, export_trip_markdown


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and seed demo records on startup."""
    init_db()
    seed_demo_data()
    yield


app = FastAPI(
    title="AtlasTrail Travel Management API",
    version="1.1.0",
    description="Local Python + SQLite travel management backend using synthetic demo data only.",
    lifespan=lifespan,
)

cors_origins_env = os.environ.get(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
allowed_origins = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return dict(row)


def _fetch_trip_summaries(
    conn: sqlite3.Connection,
    status_filter: str | None = None,
    search: str | None = None,
) -> list[TripSummary]:
    clauses: list[str] = []
    params: list[Any] = []

    if status_filter and status_filter != "all":
        clauses.append("t.status = ?")
        params.append(status_filter)

    if search:
        pattern = f"%{search.strip()}%"
        clauses.append("(t.title LIKE ? OR t.destination LIKE ? OR t.country LIKE ?)")
        params.extend([pattern, pattern, pattern])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    rows = conn.execute(
        f"""
        SELECT
            t.*,
            COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.trip_id = t.id), 0.0) AS total_spent,
            COALESCE((SELECT SUM(b.cost) FROM bookings b WHERE b.trip_id = t.id AND b.status != 'cancelled'), 0.0) AS bookings_cost,
            (SELECT COUNT(*) FROM itinerary_items i WHERE i.trip_id = t.id) AS itinerary_count,
            (SELECT COUNT(*) FROM checklist_items c WHERE c.trip_id = t.id AND c.is_completed = 1) AS checklist_done,
            (SELECT COUNT(*) FROM checklist_items c WHERE c.trip_id = t.id) AS checklist_total,
            (SELECT COUNT(*) FROM trip_notes n WHERE n.trip_id = t.id) AS notes_count
        FROM trips t
        {where_sql}
        ORDER BY t.start_date ASC, t.id DESC
        """,
        params,
    ).fetchall()

    return [TripSummary(**_row_to_dict(r)) for r in rows]


def _ensure_trip_exists(conn: sqlite3.Connection, trip_id: int) -> sqlite3.Row:
    row = conn.execute("SELECT * FROM trips WHERE id = ?", (trip_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    return row


def _apply_partial_update(
    conn: sqlite3.Connection,
    table: str,
    record_id: int,
    updates: dict[str, Any],
    not_found_detail: str,
) -> sqlite3.Row:
    existing = conn.execute(f"SELECT * FROM {table} WHERE id = ?", (record_id,)).fetchone()
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=not_found_detail)

    if updates:
        set_clause = ", ".join(f"{col} = ?" for col in updates)
        values = list(updates.values()) + [record_id]
        conn.execute(f"UPDATE {table} SET {set_clause} WHERE id = ?", values)

    return conn.execute(f"SELECT * FROM {table} WHERE id = ?", (record_id,)).fetchone()


def _load_trip_detail(conn: sqlite3.Connection, trip_id: int) -> TripDetail:
    trip_row = _ensure_trip_exists(conn, trip_id)
    summary = next((t for t in _fetch_trip_summaries(conn) if t.id == trip_id), None)
    if not summary:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")

    itinerary_rows = conn.execute(
        "SELECT * FROM itinerary_items WHERE trip_id = ? ORDER BY day_date ASC, start_time ASC, id ASC",
        (trip_id,),
    ).fetchall()
    booking_rows = conn.execute(
        "SELECT * FROM bookings WHERE trip_id = ? ORDER BY start_date ASC, id ASC",
        (trip_id,),
    ).fetchall()
    expense_rows = conn.execute(
        "SELECT * FROM expenses WHERE trip_id = ? ORDER BY expense_date DESC, id DESC",
        (trip_id,),
    ).fetchall()
    checklist_rows = conn.execute(
        "SELECT * FROM checklist_items WHERE trip_id = ? ORDER BY is_completed ASC, id ASC",
        (trip_id,),
    ).fetchall()
    note_rows = conn.execute(
        "SELECT * FROM trip_notes WHERE trip_id = ? ORDER BY id DESC",
        (trip_id,),
    ).fetchall()

    compliance = evaluate_policy_compliance(conn, trip_row)

    return TripDetail(
        **summary.model_dump(),
        itinerary=[ItineraryItem(**_row_to_dict(r)) for r in itinerary_rows],
        bookings=[Booking(**_row_to_dict(r)) for r in booking_rows],
        expenses=[Expense(**_row_to_dict(r)) for r in expense_rows],
        checklist=[
            ChecklistItem(**{**_row_to_dict(r), "is_completed": bool(r["is_completed"])})
            for r in checklist_rows
        ],
        trip_notes=[TripNote(**_row_to_dict(r)) for r in note_rows],
        compliance=compliance,
    )


@app.get("/api/health")
def health_check():
    """Return service health status."""
    return {"status": "ok", "mode": "demo"}


@app.post("/api/demo/reset")
def reset_demo_data():
    """Restore synthetic demo trips, policies, guides, and travelers."""
    seed_demo_data(force=True)
    return {"status": "reset", "message": "Demo data restored."}


@app.get("/api/dashboard", response_model=DashboardStats)
def get_dashboard():
    """Aggregate high-level travel metrics for the dashboard."""
    with get_connection() as conn:
        trips = _fetch_trip_summaries(conn)
        total_trips = len(trips)
        active_trips = sum(1 for t in trips if t.status in ("planning", "booked", "in_progress"))
        completed_trips = sum(1 for t in trips if t.status == "completed")
        total_budget = round(sum(t.budget for t in trips), 2)
        total_spent = round(sum(t.total_spent for t in trips), 2)
        checklist_completed = sum(t.checklist_done for t in trips)
        checklist_total = sum(t.checklist_total for t in trips)

        cat_rows = conn.execute(
            "SELECT category, COALESCE(SUM(amount), 0.0) AS total FROM expenses GROUP BY category"
        ).fetchall()
        category_spend = {row["category"]: round(row["total"], 2) for row in cat_rows}

        upcoming_trips = [t for t in trips if t.status in ("planning", "booked", "in_progress")][:4]

        itinerary_rows = conn.execute(
            """
            SELECT i.*, t.title AS trip_title, t.destination AS trip_destination
            FROM itinerary_items i
            JOIN trips t ON t.id = i.trip_id
            WHERE t.status IN ('planning', 'booked', 'in_progress')
            ORDER BY i.day_date ASC, i.start_time ASC
            LIMIT 6
            """
        ).fetchall()

        return DashboardStats(
            total_trips=total_trips,
            active_trips=active_trips,
            completed_trips=completed_trips,
            total_budget=total_budget,
            total_spent=total_spent,
            checklist_completed=checklist_completed,
            checklist_total=checklist_total,
            category_spend=category_spend,
            upcoming_trips=upcoming_trips,
            upcoming_itinerary=[_row_to_dict(r) for r in itinerary_rows],
        )


@app.get("/api/analytics", response_model=AnalyticsSummary)
def get_analytics():
    """Return portfolio analytics, destination breakdown, and policy compliance summary."""
    with get_connection() as conn:
        return AnalyticsSummary(**build_analytics_summary(conn))


@app.get("/api/currencies/convert", response_model=CurrencyConversionResult)
def get_currency_conversion(
    amount: float = Query(default=100.0, ge=0.0),
    from_currency: str = Query(default="USD"),
    to_currency: str = Query(default="EUR"),
):
    """Convert an amount using static local demo reference rates."""
    return CurrencyConversionResult(**convert_currency(amount, from_currency, to_currency))


@app.get("/api/trips", response_model=list[TripSummary])
def list_trips(
    trip_status: TripStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
):
    """List trips with optional status and text filters."""
    with get_connection() as conn:
        return _fetch_trip_summaries(conn, status_filter=trip_status, search=search)


@app.post("/api/trips", response_model=TripSummary, status_code=status.HTTP_201_CREATED)
def create_trip(payload: TripCreate):
    """Create a new trip."""
    if payload.end_date < payload.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="end_date cannot be earlier than start_date",
        )
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO trips (title, destination, country, start_date, end_date, status, budget, currency, travelers_count, policy_id, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.title,
                payload.destination,
                payload.country,
                payload.start_date,
                payload.end_date,
                payload.status,
                payload.budget,
                payload.currency.upper(),
                payload.travelers_count,
                payload.policy_id,
                payload.notes,
            ),
        )
        trip_id = cur.lastrowid
        summaries = _fetch_trip_summaries(conn)
        for item in summaries:
            if item.id == trip_id:
                return item
        raise HTTPException(status_code=500, detail="Created trip could not be loaded")


@app.get("/api/trips/{trip_id}", response_model=TripDetail)
def get_trip_detail(trip_id: int):
    """Return a single trip with its itinerary, bookings, expenses, checklist, and notes."""
    with get_connection() as conn:
        return _load_trip_detail(conn, trip_id)


@app.patch("/api/trips/{trip_id}", response_model=TripSummary)
def update_trip(trip_id: int, payload: TripUpdate):
    """Update fields on an existing trip."""
    updates = payload.model_dump(exclude_unset=True)
    if "currency" in updates and updates["currency"]:
        updates["currency"] = updates["currency"].upper()

    with get_connection() as conn:
        existing = _ensure_trip_exists(conn, trip_id)
        start_date = updates.get("start_date", existing["start_date"])
        end_date = updates.get("end_date", existing["end_date"])
        if end_date < start_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="end_date cannot be earlier than start_date",
            )
        _apply_partial_update(conn, "trips", trip_id, updates, "Trip not found")
        summary = next((t for t in _fetch_trip_summaries(conn) if t.id == trip_id), None)
        return summary


@app.post("/api/trips/{trip_id}/clone", response_model=TripSummary, status_code=status.HTTP_201_CREATED)
def clone_trip(trip_id: int, payload: TripCloneRequest):
    """Clone an existing trip's structure (itinerary and checklist) to new dates."""
    if payload.end_date < payload.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="end_date cannot be earlier than start_date",
        )
    with get_connection() as conn:
        src = _ensure_trip_exists(conn, trip_id)
        src_start = date.fromisoformat(src["start_date"])
        new_start = date.fromisoformat(payload.start_date)
        shift_days = (new_start - src_start).days

        cur = conn.execute(
            """
            INSERT INTO trips (title, destination, country, start_date, end_date, status, budget, currency, travelers_count, policy_id, notes)
            VALUES (?, ?, ?, ?, ?, 'planning', ?, ?, ?, ?, ?)
            """,
            (
                payload.title,
                src["destination"],
                src["country"],
                payload.start_date,
                payload.end_date,
                src["budget"],
                src["currency"],
                src["travelers_count"],
                src["policy_id"],
                src["notes"],
            ),
        )
        new_trip_id = cur.lastrowid

        itin_rows = conn.execute(
            "SELECT * FROM itinerary_items WHERE trip_id = ?", (trip_id,)
        ).fetchall()
        for row in itin_rows:
            shifted_date = (date.fromisoformat(row["day_date"]) + timedelta(days=shift_days)).isoformat()
            conn.execute(
                """
                INSERT INTO itinerary_items (trip_id, day_date, start_time, end_time, title, category, location, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    new_trip_id,
                    shifted_date,
                    row["start_time"],
                    row["end_time"],
                    row["title"],
                    row["category"],
                    row["location"],
                    row["notes"],
                ),
            )

        chk_rows = conn.execute(
            "SELECT * FROM checklist_items WHERE trip_id = ?", (trip_id,)
        ).fetchall()
        for row in chk_rows:
            conn.execute(
                """
                INSERT INTO checklist_items (trip_id, title, category, is_completed)
                VALUES (?, ?, ?, 0)
                """,
                (new_trip_id, row["title"], row["category"]),
            )

        summary = next((t for t in _fetch_trip_summaries(conn) if t.id == new_trip_id), None)
        return summary


@app.get("/api/trips/{trip_id}/export")
def export_trip(
    trip_id: int,
    export_format: Literal["markdown", "csv", "json"] = Query(default="markdown", alias="format"),
):
    """Export a trip packet as Markdown, CSV expense ledger, or JSON."""
    with get_connection() as conn:
        detail = _load_trip_detail(conn, trip_id)
        detail_dict = detail.model_dump()

    if export_format == "json":
        return detail_dict
    if export_format == "csv":
        csv_body = export_expenses_csv(detail_dict)
        return Response(
            content=csv_body,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="trip-{trip_id}-expenses.csv"'},
        )
    md_body = export_trip_markdown(detail_dict)
    return Response(
        content=md_body,
        media_type="text/markdown",
        headers={"Content-Disposition": f'attachment; filename="trip-{trip_id}-packet.md"'},
    )


@app.delete("/api/trips/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(trip_id: int):
    """Delete a trip and all nested items via cascade."""
    with get_connection() as conn:
        _ensure_trip_exists(conn, trip_id)
        conn.execute("DELETE FROM trips WHERE id = ?", (trip_id,))


# --- Itinerary Endpoints ---


@app.post("/api/trips/{trip_id}/itinerary", response_model=ItineraryItem, status_code=status.HTTP_201_CREATED)
def add_itinerary_item(trip_id: int, payload: ItineraryItemCreate):
    with get_connection() as conn:
        _ensure_trip_exists(conn, trip_id)
        cur = conn.execute(
            """
            INSERT INTO itinerary_items (trip_id, day_date, start_time, end_time, title, category, location, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                trip_id,
                payload.day_date,
                payload.start_time,
                payload.end_time,
                payload.title,
                payload.category,
                payload.location,
                payload.notes,
            ),
        )
        row = conn.execute("SELECT * FROM itinerary_items WHERE id = ?", (cur.lastrowid,)).fetchone()
        return ItineraryItem(**_row_to_dict(row))


@app.patch("/api/itinerary/{item_id}", response_model=ItineraryItem)
def update_itinerary_item(item_id: int, payload: ItineraryItemUpdate):
    updates = payload.model_dump(exclude_unset=True)
    with get_connection() as conn:
        row = _apply_partial_update(conn, "itinerary_items", item_id, updates, "Itinerary item not found")
        return ItineraryItem(**_row_to_dict(row))


@app.delete("/api/itinerary/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_itinerary_item(item_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM itinerary_items WHERE id = ?", (item_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Itinerary item not found")


# --- Bookings Endpoints ---


@app.post("/api/trips/{trip_id}/bookings", response_model=Booking, status_code=status.HTTP_201_CREATED)
def add_booking(trip_id: int, payload: BookingCreate):
    with get_connection() as conn:
        _ensure_trip_exists(conn, trip_id)
        cur = conn.execute(
            """
            INSERT INTO bookings (trip_id, booking_type, provider, reference_code, status, start_date, end_date, location, cost, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                trip_id,
                payload.booking_type,
                payload.provider,
                payload.reference_code,
                payload.status,
                payload.start_date,
                payload.end_date,
                payload.location,
                payload.cost,
                payload.notes,
            ),
        )
        row = conn.execute("SELECT * FROM bookings WHERE id = ?", (cur.lastrowid,)).fetchone()
        return Booking(**_row_to_dict(row))


@app.patch("/api/bookings/{booking_id}", response_model=Booking)
def update_booking(booking_id: int, payload: BookingUpdate):
    updates = payload.model_dump(exclude_unset=True)
    with get_connection() as conn:
        row = _apply_partial_update(conn, "bookings", booking_id, updates, "Booking not found")
        return Booking(**_row_to_dict(row))


@app.delete("/api/bookings/{booking_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_booking(booking_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")


# --- Expenses Endpoints ---


@app.post("/api/trips/{trip_id}/expenses", response_model=Expense, status_code=status.HTTP_201_CREATED)
def add_expense(trip_id: int, payload: ExpenseCreate):
    with get_connection() as conn:
        _ensure_trip_exists(conn, trip_id)
        cur = conn.execute(
            """
            INSERT INTO expenses (trip_id, category, description, amount, expense_date, paid_by)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                trip_id,
                payload.category,
                payload.description,
                payload.amount,
                payload.expense_date,
                payload.paid_by,
            ),
        )
        row = conn.execute("SELECT * FROM expenses WHERE id = ?", (cur.lastrowid,)).fetchone()
        return Expense(**_row_to_dict(row))


@app.patch("/api/expenses/{expense_id}", response_model=Expense)
def update_expense(expense_id: int, payload: ExpenseUpdate):
    updates = payload.model_dump(exclude_unset=True)
    with get_connection() as conn:
        row = _apply_partial_update(conn, "expenses", expense_id, updates, "Expense not found")
        return Expense(**_row_to_dict(row))


@app.delete("/api/expenses/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(expense_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM expenses WHERE id = ?", (expense_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")


# --- Checklist Endpoints ---


@app.post("/api/trips/{trip_id}/checklist", response_model=ChecklistItem, status_code=status.HTTP_201_CREATED)
def add_checklist_item(trip_id: int, payload: ChecklistItemCreate):
    with get_connection() as conn:
        _ensure_trip_exists(conn, trip_id)
        cur = conn.execute(
            """
            INSERT INTO checklist_items (trip_id, title, category, is_completed)
            VALUES (?, ?, ?, ?)
            """,
            (
                trip_id,
                payload.title,
                payload.category,
                int(payload.is_completed),
            ),
        )
        row = conn.execute("SELECT * FROM checklist_items WHERE id = ?", (cur.lastrowid,)).fetchone()
        return ChecklistItem(**{**_row_to_dict(row), "is_completed": bool(row["is_completed"])})


@app.patch("/api/checklist/{item_id}", response_model=ChecklistItem)
def update_checklist_item(item_id: int, payload: ChecklistItemUpdate):
    updates = payload.model_dump(exclude_unset=True)
    if "is_completed" in updates and updates["is_completed"] is not None:
        updates["is_completed"] = int(updates["is_completed"])
    with get_connection() as conn:
        row = _apply_partial_update(conn, "checklist_items", item_id, updates, "Checklist item not found")
        return ChecklistItem(**{**_row_to_dict(row), "is_completed": bool(row["is_completed"])})


@app.delete("/api/checklist/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_checklist_item(item_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM checklist_items WHERE id = ?", (item_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Checklist item not found")


# --- Trip Notes Endpoints ---


@app.post("/api/trips/{trip_id}/notes", response_model=TripNote, status_code=status.HTTP_201_CREATED)
def add_trip_note(trip_id: int, payload: TripNoteCreate):
    with get_connection() as conn:
        _ensure_trip_exists(conn, trip_id)
        cur = conn.execute(
            """
            INSERT INTO trip_notes (trip_id, author, tag, content)
            VALUES (?, ?, ?, ?)
            """,
            (trip_id, payload.author, payload.tag, payload.content),
        )
        row = conn.execute("SELECT * FROM trip_notes WHERE id = ?", (cur.lastrowid,)).fetchone()
        return TripNote(**_row_to_dict(row))


@app.delete("/api/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip_note(note_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM trip_notes WHERE id = ?", (note_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip note not found")


# --- Travel Policies Endpoints ---


@app.get("/api/policies", response_model=list[TravelPolicy])
def list_policies():
    """List synthetic demo travel policies."""
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM travel_policies ORDER BY id ASC").fetchall()
        return [
            TravelPolicy(**{**_row_to_dict(r), "require_preapproval": bool(r["require_preapproval"])})
            for r in rows
        ]


@app.post("/api/policies", response_model=TravelPolicy, status_code=status.HTTP_201_CREATED)
def create_policy(payload: TravelPolicyCreate):
    """Create a new synthetic travel policy."""
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO travel_policies (name, tier, max_lodging_per_night, max_daily_dining, max_trip_budget, require_preapproval, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.name,
                payload.tier,
                payload.max_lodging_per_night,
                payload.max_daily_dining,
                payload.max_trip_budget,
                int(payload.require_preapproval),
                payload.notes,
            ),
        )
        row = conn.execute("SELECT * FROM travel_policies WHERE id = ?", (cur.lastrowid,)).fetchone()
        return TravelPolicy(**{**_row_to_dict(row), "require_preapproval": bool(row["require_preapproval"])})


@app.patch("/api/policies/{policy_id}", response_model=TravelPolicy)
def update_policy(policy_id: int, payload: TravelPolicyUpdate):
    updates = payload.model_dump(exclude_unset=True)
    if "require_preapproval" in updates and updates["require_preapproval"] is not None:
        updates["require_preapproval"] = int(updates["require_preapproval"])
    with get_connection() as conn:
        row = _apply_partial_update(conn, "travel_policies", policy_id, updates, "Policy not found")
        return TravelPolicy(**{**_row_to_dict(row), "require_preapproval": bool(row["require_preapproval"])})


@app.delete("/api/policies/{policy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_policy(policy_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM travel_policies WHERE id = ?", (policy_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Policy not found")


# --- Destination Guides Endpoints ---


@app.get("/api/guides", response_model=list[DestinationGuide])
def list_guides():
    """List curated synthetic destination guides."""
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM destination_guides ORDER BY id ASC").fetchall()
        return [DestinationGuide(**_row_to_dict(r)) for r in rows]


@app.post("/api/guides", response_model=DestinationGuide, status_code=status.HTTP_201_CREATED)
def create_guide(payload: DestinationGuideCreate):
    """Add a synthetic destination guide."""
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO destination_guides (city, country, region, best_season, suggested_days, estimated_daily_budget, currency, transit_tips, highlights, sample_packing)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.city,
                payload.country,
                payload.region,
                payload.best_season,
                payload.suggested_days,
                payload.estimated_daily_budget,
                payload.currency.upper(),
                payload.transit_tips,
                payload.highlights,
                payload.sample_packing,
            ),
        )
        row = conn.execute("SELECT * FROM destination_guides WHERE id = ?", (cur.lastrowid,)).fetchone()
        return DestinationGuide(**_row_to_dict(row))


@app.delete("/api/guides/{guide_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_guide(guide_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM destination_guides WHERE id = ?", (guide_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Guide not found")


# --- Demo Travelers Directory ---


@app.get("/api/travelers", response_model=list[Traveler])
def list_travelers():
    """List synthetic demo traveler profiles."""
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM travelers ORDER BY id ASC").fetchall()
        return [Traveler(**_row_to_dict(r)) for r in rows]


@app.post("/api/travelers", response_model=Traveler, status_code=status.HTTP_201_CREATED)
def create_traveler(payload: TravelerCreate):
    """Create a synthetic demo traveler profile."""
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO travelers (display_name, role, email, city_label, notes)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                payload.display_name,
                payload.role,
                payload.email,
                payload.city_label,
                payload.notes,
            ),
        )
        row = conn.execute("SELECT * FROM travelers WHERE id = ?", (cur.lastrowid,)).fetchone()
        return Traveler(**_row_to_dict(row))


@app.delete("/api/travelers/{traveler_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_traveler(traveler_id: int):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM travelers WHERE id = ?", (traveler_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Traveler not found")
