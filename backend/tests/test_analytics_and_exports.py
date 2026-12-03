"""Tests for analytics, policy compliance, destination guides, currency conversion, cloning, and exports."""

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_extended.db"
    monkeypatch.setenv("TRAVEL_DB_PATH", str(db_file))
    with TestClient(app) as test_client:
        yield test_client


def test_analytics_and_currency_conversion(client):
    analytics_res = client.get("/api/analytics")
    assert analytics_res.status_code == 200
    data = analytics_res.json()
    assert data["total_trips"] == 3
    assert data["average_trip_days"] > 0
    assert data["booking_confirmation_rate"] == 85.7
    assert len(data["destination_breakdown"]) == 3
    assert len(data["monthly_spend"]) >= 3

    conv_res = client.get(
        "/api/currencies/convert",
        params={"amount": 100, "from_currency": "USD", "to_currency": "EUR"},
    )
    assert conv_res.status_code == 200
    conv = conv_res.json()
    assert conv["converted_amount"] == 92.0
    assert "JPY" in conv["available_currencies"]

    bad_conv = client.get(
        "/api/currencies/convert",
        params={"amount": 50, "from_currency": "USD", "to_currency": "ZZZ"},
    )
    assert bad_conv.status_code == 400


def test_policies_compliance_and_notes(client):
    policy_res = client.post(
        "/api/policies",
        json={
            "name": "Strict Demo Cap",
            "tier": "standard",
            "max_lodging_per_night": 100.0,
            "max_daily_dining": 30.0,
            "max_trip_budget": 1200.0,
            "require_preapproval": True,
            "notes": "Test cap",
        },
    )
    assert policy_res.status_code == 201
    policy_id = policy_res.json()["id"]

    trip_res = client.post(
        "/api/trips",
        json={
            "title": "Policy Check Trip (Demo)",
            "destination": "Sample Bay",
            "country": "DemoLand",
            "start_date": "2027-10-01",
            "end_date": "2027-10-03",
            "status": "planning",
            "budget": 1500.0,
            "policy_id": policy_id,
        },
    )
    assert trip_res.status_code == 201
    trip_id = trip_res.json()["id"]

    client.post(
        f"/api/trips/{trip_id}/expenses",
        json={
            "category": "lodging",
            "description": "Demo hotel stay",
            "amount": 500.0,
            "expense_date": "2027-09-15",
            "paid_by": "Alex Demo",
        },
    )

    note_res = client.post(
        f"/api/trips/{trip_id}/notes",
        json={
            "author": "Sam Test",
            "tag": "budget",
            "content": "Reviewing policy threshold for workshop trip.",
        },
    )
    assert note_res.status_code == 201
    note_id = note_res.json()["id"]

    detail = client.get(f"/api/trips/{trip_id}").json()
    assert detail["compliance"] is not None
    assert detail["compliance"]["compliant"] is False
    assert len(detail["compliance"]["warnings"]) >= 2
    assert len(detail["trip_notes"]) == 1

    assert client.delete(f"/api/notes/{note_id}").status_code == 204
    assert client.delete(f"/api/policies/{policy_id}").status_code == 204


def test_guides_clone_and_exports(client):
    guides = client.get("/api/guides").json()
    assert len(guides) == 4

    new_guide = client.post(
        "/api/guides",
        json={
            "city": "Demo Harbor",
            "country": "SampleLand",
            "region": "Coast",
            "best_season": "Summer",
            "suggested_days": 4,
            "estimated_daily_budget": 180.0,
            "currency": "USD",
            "transit_tips": "Local shuttle loop.",
            "highlights": "Boardwalk & lighthouse.",
            "sample_packing": "Windbreaker, sneakers.",
        },
    )
    assert new_guide.status_code == 201
    guide_id = new_guide.json()["id"]
    assert client.delete(f"/api/guides/{guide_id}").status_code == 204

    trips = client.get("/api/trips").json()
    source_id = trips[0]["id"]

    clone_res = client.post(
        f"/api/trips/{source_id}/clone",
        json={
            "title": "Cloned Demo Trip",
            "start_date": "2027-11-01",
            "end_date": "2027-11-07",
        },
    )
    assert clone_res.status_code == 201
    cloned = clone_res.json()
    assert cloned["title"] == "Cloned Demo Trip"
    assert cloned["itinerary_count"] == trips[0]["itinerary_count"]
    assert cloned["checklist_done"] == 0

    md_res = client.get(f"/api/trips/{source_id}/export", params={"format": "markdown"})
    assert md_res.status_code == 200
    assert "# " in md_res.text

    csv_res = client.get(f"/api/trips/{source_id}/export", params={"format": "csv"})
    assert csv_res.status_code == 200
    assert "Trip,Expense Date,Category,Description,Amount,Currency,Paid By" in csv_res.text

    json_res = client.get(f"/api/trips/{source_id}/export", params={"format": "json"})
    assert json_res.status_code == 200
    assert json_res.json()["id"] == source_id
