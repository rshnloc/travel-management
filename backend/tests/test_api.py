"""API tests for AtlasTrail Travel Management using an isolated temporary SQLite database."""

import os
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_travel.db"
    monkeypatch.setenv("TRAVEL_DB_PATH", str(db_file))
    with TestClient(app) as test_client:
        yield test_client


def test_health_and_demo_seed(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    trips = client.get("/api/trips").json()
    assert len(trips) == 3

    travelers = client.get("/api/travelers").json()
    assert len(travelers) == 3
    assert all(t["email"].endswith("@example.com") for t in travelers)


def test_trip_crud_and_nested_resources(client):
    create_res = client.post(
        "/api/trips",
        json={
            "title": "Test Nordic Loop",
            "destination": "Oslo & Bergen",
            "country": "Norway",
            "start_date": "2027-08-01",
            "end_date": "2027-08-07",
            "status": "planning",
            "budget": 3000,
            "currency": "USD",
            "travelers_count": 2,
            "notes": "Demo test trip",
        },
    )
    assert create_res.status_code == 201
    trip = create_res.json()
    trip_id = trip["id"]
    assert trip["title"] == "Test Nordic Loop"

    # Invalid end date before start date
    bad_res = client.post(
        "/api/trips",
        json={
            "title": "Invalid Dates",
            "destination": "Demo",
            "start_date": "2027-08-10",
            "end_date": "2027-08-01",
        },
    )
    assert bad_res.status_code == 400

    # Add itinerary item
    itin_res = client.post(
        f"/api/trips/{trip_id}/itinerary",
        json={
            "day_date": "2027-08-02",
            "start_time": "10:00",
            "title": "Scenic Fjord Ferry (Demo)",
            "category": "transport",
            "location": "Harbor Pier 1",
        },
    )
    assert itin_res.status_code == 201
    itin_id = itin_res.json()["id"]

    # Add booking
    booking_res = client.post(
        f"/api/trips/{trip_id}/bookings",
        json={
            "booking_type": "hotel",
            "provider": "Demo Harbor Hotel",
            "reference_code": "DEMO-OSL-01",
            "status": "confirmed",
            "start_date": "2027-08-01",
            "end_date": "2027-08-04",
            "cost": 620.0,
        },
    )
    assert booking_res.status_code == 201

    # Add expense
    exp_res = client.post(
        f"/api/trips/{trip_id}/expenses",
        json={
            "category": "lodging",
            "description": "Harbor hotel deposit",
            "amount": 620.0,
            "expense_date": "2027-05-01",
            "paid_by": "Alex Demo",
        },
    )
    assert exp_res.status_code == 201

    # Add checklist item and toggle it
    chk_res = client.post(
        f"/api/trips/{trip_id}/checklist",
        json={"title": "Pack rain jacket", "category": "clothing", "is_completed": False},
    )
    assert chk_res.status_code == 201
    chk_id = chk_res.json()["id"]

    toggle_res = client.patch(f"/api/checklist/{chk_id}", json={"is_completed": True})
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_completed"] is True

    # Verify detail aggregation
    detail = client.get(f"/api/trips/{trip_id}").json()
    assert detail["total_spent"] == 620.0
    assert detail["bookings_cost"] == 620.0
    assert detail["itinerary_count"] == 1
    assert detail["checklist_done"] == 1
    assert detail["checklist_total"] == 1

    # Delete itinerary item & trip
    assert client.delete(f"/api/itinerary/{itin_id}").status_code == 204
    assert client.delete(f"/api/trips/{trip_id}").status_code == 204
    assert client.get(f"/api/trips/{trip_id}").status_code == 404


def test_dashboard_and_demo_reset(client):
    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    data = dash.json()
    assert data["total_trips"] == 3
    assert data["total_budget"] > 0

    reset_res = client.post("/api/demo/reset")
    assert reset_res.status_code == 200
    assert reset_res.json()["status"] == "reset"
