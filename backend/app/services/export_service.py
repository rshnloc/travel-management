"""Export helpers for generating CSV and Markdown trip packets."""

import csv
import io
from typing import Any


def export_trip_markdown(trip_detail: dict[str, Any]) -> str:
    """Format a full trip record as a clean Markdown itinerary and budget packet."""
    lines = [
        f"# {trip_detail['title']}",
        "",
        f"- **Destination:** {trip_detail['destination']} ({trip_detail.get('country') or 'Demo'})",
        f"- **Dates:** {trip_detail['start_date']} to {trip_detail['end_date']}",
        f"- **Status:** {trip_detail['status']}",
        f"- **Budget:** {trip_detail['currency']} {trip_detail['budget']:.2f}",
        f"- **Total Spent:** {trip_detail['currency']} {trip_detail['total_spent']:.2f}",
        "",
        "## Itinerary",
    ]

    if not trip_detail["itinerary"]:
        lines.append("_No itinerary items scheduled._")
    else:
        for item in trip_detail["itinerary"]:
            loc = f" @ {item['location']}" if item.get("location") else ""
            lines.append(
                f"- **{item['day_date']} {item['start_time']}** [{item['category']}] {item['title']}{loc}"
            )

    lines.extend(["", "## Bookings"])
    if not trip_detail["bookings"]:
        lines.append("_No bookings recorded._")
    else:
        for b in trip_detail["bookings"]:
            ref = f" (Ref: {b['reference_code']})" if b.get("reference_code") else ""
            lines.append(
                f"- **{b['booking_type'].upper()}** — {b['provider']}{ref} | {b['status']} | {trip_detail['currency']} {b['cost']:.2f}"
            )

    lines.extend(["", "## Expenses"])
    if not trip_detail["expenses"]:
        lines.append("_No expenses logged._")
    else:
        for e in trip_detail["expenses"]:
            lines.append(
                f"- {e['expense_date']} | {e['category']} | {e['description']} | {trip_detail['currency']} {e['amount']:.2f} (Paid by: {e['paid_by']})"
            )

    lines.extend(["", "## Checklist"])
    if not trip_detail["checklist"]:
        lines.append("_No checklist items._")
    else:
        for c in trip_detail["checklist"]:
            mark = "x" if c["is_completed"] else " "
            lines.append(f"- [{mark}] {c['title']} ({c['category']})")

    return "\n".join(lines) + "\n"


def export_expenses_csv(trip_detail: dict[str, Any]) -> str:
    """Generate CSV text for a trip's expense ledger."""
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["Trip", "Expense Date", "Category", "Description", "Amount", "Currency", "Paid By"]
    )
    for exp in trip_detail["expenses"]:
        writer.writerow(
            [
                trip_detail["title"],
                exp["expense_date"],
                exp["category"],
                exp["description"],
                f"{exp['amount']:.2f}",
                trip_detail["currency"],
                exp["paid_by"],
            ]
        )
    return buffer.getvalue()
