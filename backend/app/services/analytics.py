"""Analytics and travel policy compliance calculations."""

from datetime import date
import sqlite3

from ..schemas import PolicyComplianceReport


def calculate_trip_days(start_date: str, end_date: str) -> int:
    """Return inclusive trip duration in days (minimum 1)."""
    try:
        start = date.fromisoformat(start_date)
        end = date.fromisoformat(end_date)
        return max(1, (end - start).days + 1)
    except ValueError:
        return 1


def evaluate_policy_compliance(
    conn: sqlite3.Connection, trip_row: sqlite3.Row
) -> PolicyComplianceReport | None:
    """Evaluate a trip's expenses against its assigned synthetic travel policy."""
    policy_id = trip_row["policy_id"]
    if not policy_id:
        return None

    policy = conn.execute(
        "SELECT * FROM travel_policies WHERE id = ?", (policy_id,)
    ).fetchone()
    if not policy:
        return None

    trip_id = trip_row["id"]
    days = calculate_trip_days(trip_row["start_date"], trip_row["end_date"])
    nights = max(1, days - 1)

    expenses = conn.execute(
        "SELECT category, amount FROM expenses WHERE trip_id = ?", (trip_id,)
    ).fetchall()

    total_spent = sum(row["amount"] for row in expenses)
    lodging_total = sum(row["amount"] for row in expenses if row["category"] == "lodging")
    dining_total = sum(row["amount"] for row in expenses if row["category"] == "dining")

    lodging_per_night = round(lodging_total / nights, 2)
    daily_dining_avg = round(dining_total / days, 2)

    warnings: list[str] = []
    if lodging_per_night > policy["max_lodging_per_night"]:
        warnings.append(
            f"Lodging average ({lodging_per_night:.2f}/night) exceeds cap ({policy['max_lodging_per_night']:.2f}/night)."
        )
    if daily_dining_avg > policy["max_daily_dining"]:
        warnings.append(
            f"Daily dining average ({daily_dining_avg:.2f}/day) exceeds cap ({policy['max_daily_dining']:.2f}/day)."
        )
    if trip_row["budget"] > policy["max_trip_budget"] or total_spent > policy["max_trip_budget"]:
        warnings.append(
            f"Trip budget/spend exceeds policy max ({policy['max_trip_budget']:.2f})."
        )
    if policy["require_preapproval"] and trip_row["status"] == "planning":
        warnings.append("Policy requires pre-approval before booking.")

    return PolicyComplianceReport(
        trip_id=trip_id,
        policy_name=policy["name"],
        compliant=len(warnings) == 0,
        warnings=warnings,
        lodging_per_night=lodging_per_night,
        daily_dining_avg=daily_dining_avg,
    )


def build_analytics_summary(conn: sqlite3.Connection) -> dict:
    """Compute portfolio-level travel analytics across all trips."""
    trips = conn.execute("SELECT * FROM trips ORDER BY start_date ASC").fetchall()
    total_trips = len(trips)

    if total_trips == 0:
        return {
            "total_trips": 0,
            "average_trip_days": 0.0,
            "average_daily_spend": 0.0,
            "booking_confirmation_rate": 0.0,
            "budget_variance": 0.0,
            "destination_breakdown": [],
            "monthly_spend": [],
            "policy_compliance": [],
        }

    total_days = 0
    total_budget = 0.0
    total_spent = 0.0
    destination_map: dict[str, dict] = {}
    compliance_rows: list[dict] = []

    for trip in trips:
        days = calculate_trip_days(trip["start_date"], trip["end_date"])
        total_days += days
        total_budget += trip["budget"]

        spent_row = conn.execute(
            "SELECT COALESCE(SUM(amount), 0.0) AS total FROM expenses WHERE trip_id = ?",
            (trip["id"],),
        ).fetchone()
        trip_spent = float(spent_row["total"])
        total_spent += trip_spent

        dest_key = f"{trip['destination']} ({trip['country'] or 'Demo'})"
        if dest_key not in destination_map:
            destination_map[dest_key] = {
                "destination": dest_key,
                "trips": 0,
                "budget": 0.0,
                "spent": 0.0,
            }
        destination_map[dest_key]["trips"] += 1
        destination_map[dest_key]["budget"] = round(
            destination_map[dest_key]["budget"] + trip["budget"], 2
        )
        destination_map[dest_key]["spent"] = round(
            destination_map[dest_key]["spent"] + trip_spent, 2
        )

        report = evaluate_policy_compliance(conn, trip)
        if report:
            compliance_rows.append(
                {
                    "trip_id": trip["id"],
                    "trip_title": trip["title"],
                    "policy_name": report.policy_name,
                    "compliant": report.compliant,
                    "warnings": report.warnings,
                }
            )

    booking_stats = conn.execute(
        """
        SELECT
            COUNT(*) AS total_bookings,
            SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_bookings
        FROM bookings
        WHERE status != 'cancelled'
        """
    ).fetchone()
    total_b = booking_stats["total_bookings"] or 0
    confirmed_b = booking_stats["confirmed_bookings"] or 0
    confirmation_rate = round((confirmed_b / total_b) * 100, 1) if total_b > 0 else 100.0

    monthly_rows = conn.execute(
        """
        SELECT substr(expense_date, 1, 7) AS month, ROUND(SUM(amount), 2) AS total
        FROM expenses
        GROUP BY substr(expense_date, 1, 7)
        ORDER BY month ASC
        """
    ).fetchall()

    return {
        "total_trips": total_trips,
        "average_trip_days": round(total_days / total_trips, 1),
        "average_daily_spend": round(total_spent / max(1, total_days), 2),
        "booking_confirmation_rate": confirmation_rate,
        "budget_variance": round(total_budget - total_spent, 2),
        "destination_breakdown": list(destination_map.values()),
        "monthly_spend": [{"month": r["month"], "total": r["total"]} for r in monthly_rows],
        "policy_compliance": compliance_rows,
    }
