"""Synthetic demo seed data (no real PII, no credentials)."""

from .database import get_connection


def seed_demo_data(db_path: str | None = None, force: bool = False) -> bool:
    """Populate the database with synthetic demo trips, policies, guides, and travelers."""
    with get_connection(db_path) as conn:
        existing_trips = conn.execute("SELECT COUNT(*) FROM trips").fetchone()[0]
        if existing_trips > 0 and not force:
            return False

        if force:
            conn.execute("DELETE FROM trip_notes")
            conn.execute("DELETE FROM itinerary_items")
            conn.execute("DELETE FROM bookings")
            conn.execute("DELETE FROM expenses")
            conn.execute("DELETE FROM checklist_items")
            conn.execute("DELETE FROM trips")
            conn.execute("DELETE FROM travelers")
            conn.execute("DELETE FROM travel_policies")
            conn.execute("DELETE FROM destination_guides")

        policies = [
            (
                "Standard Demo Policy",
                "standard",
                220.0,
                85.0,
                4000.0,
                0,
                "Default demo guideline for standard group itineraries.",
            ),
            (
                "Alpine & Summit Policy (Test)",
                "flexible",
                280.0,
                110.0,
                5500.0,
                1,
                "Higher lodging cap for peak mountain season demo trips.",
            ),
        ]
        conn.executemany(
            """
            INSERT INTO travel_policies (name, tier, max_lodging_per_night, max_daily_dining, max_trip_budget, require_preapproval, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            policies,
        )
        policy_rows = conn.execute("SELECT id, name FROM travel_policies ORDER BY id ASC").fetchall()
        standard_policy_id = policy_rows[0]["id"]
        flexible_policy_id = policy_rows[1]["id"]

        guides = [
            (
                "Kyoto",
                "Japan",
                "Kansai",
                "Spring & Autumn",
                6,
                260.0,
                "USD",
                "Use regional rail passes and rechargeable IC transit cards for subways and buses.",
                "Gion wooden streets, Fushimi Inari paths, Arashiyama river valley.",
                "Walking shoes, light rain shell, compact daypack, universal adapter.",
            ),
            (
                "Lucerne & Zermatt",
                "Switzerland",
                "Central & Valais Alps",
                "Summer (Jun–Sep)",
                6,
                340.0,
                "USD",
                "Reserve panoramic rail segments early; mountain pass cards cover most regional lines.",
                "Lakefront promenade, scenic mountain rail loop, high-altitude ridge trails.",
                "Layered fleece, trail shoes, sunglasses, reusable water bottle.",
            ),
            (
                "Lisbon",
                "Portugal",
                "Atlantic Coast",
                "May–Oct",
                5,
                210.0,
                "USD",
                "Coastal commuter trains run every 20 minutes; trams cover historic hillside quarters.",
                "Alfama viewpoints, tile museums, Cascais coastal rail excursion.",
                "Breathable layers, sun hat, comfortable walking sandals.",
            ),
            (
                "Vancouver",
                "Canada",
                "Pacific Northwest",
                "Jun–Sep",
                4,
                250.0,
                "USD",
                "SkyTrain connects airport and downtown; harbor ferries serve waterfront stops.",
                "Seawall bike loop, coastal cedar parks, public market.",
                "Packable windbreaker, cycling gloves, compact camera.",
            ),
        ]
        conn.executemany(
            """
            INSERT INTO destination_guides (city, country, region, best_season, suggested_days, estimated_daily_budget, currency, transit_tips, highlights, sample_packing)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            guides,
        )

        travelers = [
            (
                "Alex Demo",
                "Lead Demo Traveler",
                "alex.demo@example.com",
                "100 Demo Plaza, Sample City",
                "Synthetic traveler profile for testing itinerary assignments.",
            ),
            (
                "Sam Test",
                "Demo Coordinator",
                "sam.test@example.com",
                "200 Test Way, Example Town",
                "Synthetic coordinator contact for group bookings.",
            ),
            (
                "Jordan Sample",
                "Demo Guest",
                "jordan.sample@example.com",
                "300 Sample Road, Demo Metro",
                "Synthetic guest profile.",
            ),
        ]
        conn.executemany(
            """
            INSERT INTO travelers (display_name, role, email, city_label, notes)
            VALUES (?, ?, ?, ?, ?)
            """,
            travelers,
        )

        # Trip 1: Booked upcoming trip
        cur = conn.execute(
            """
            INSERT INTO trips (title, destination, country, start_date, end_date, status, budget, currency, travelers_count, policy_id, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Kyoto Heritage Showcase (Demo)",
                "Kyoto",
                "Japan",
                "2027-04-10",
                "2027-04-16",
                "booked",
                3600.0,
                "USD",
                2,
                standard_policy_id,
                "Synthetic spring itinerary covering historic districts, rail passes, and regional dining.",
            ),
        )
        t1 = cur.lastrowid

        conn.executemany(
            """
            INSERT INTO itinerary_items (trip_id, day_date, start_time, end_time, title, category, location, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (t1, "2027-04-10", "14:00", "15:30", "Arrival & Hotel Check-in", "lodging", "Sample Central Hotel", "Drop luggage and pick up local transit cards."),
                (t1, "2027-04-10", "18:00", "20:00", "Evening Walk in Gion District", "sightseeing", "Gion Quarter", "Demo evening stroll along preserved wooden streets."),
                (t1, "2027-04-11", "08:30", "11:30", "Fushimi Inari Trail", "sightseeing", "Southern Kyoto", "Early start before peak crowds."),
                (t1, "2027-04-11", "12:30", "14:00", "Matcha & Noodle Lunch", "dining", "Demo Tea House", "Sample regional lunch stop."),
                (t1, "2027-04-12", "09:00", "13:00", "Arashiyama Bamboo & River Boat", "activity", "West Kyoto", "Reserved morning scenic boat slot."),
            ],
        )

        conn.executemany(
            """
            INSERT INTO bookings (trip_id, booking_type, provider, reference_code, status, start_date, end_date, location, cost, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (t1, "flight", "Demo Pacific Air", "DEMO-FLT-101", "confirmed", "2027-04-09", "2027-04-10", "Demo Hub -> KIX", 1180.0, "Round-trip economy demo fare."),
                (t1, "hotel", "Sample Ryokan Suites", "DEMO-HTL-204", "confirmed", "2027-04-10", "2027-04-16", "Central Kyoto", 960.0, "6 nights with breakfast included."),
                (t1, "rail", "Test Express Rail", "DEMO-RL-309", "confirmed", "2027-04-10", "2027-04-16", "Regional Pass", 210.0, "7-day regional demo pass."),
            ],
        )

        conn.executemany(
            """
            INSERT INTO expenses (trip_id, category, description, amount, expense_date, paid_by)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            [
                (t1, "transport", "Round-trip flight deposit (Demo)", 1180.0, "2027-01-15", "Alex Demo"),
                (t1, "lodging", "Ryokan hotel reservation", 960.0, "2027-01-20", "Sam Test"),
                (t1, "transport", "Regional rail passes", 210.0, "2027-02-02", "Alex Demo"),
                (t1, "activities", "Scenic boat tour reservation", 95.0, "2027-02-10", "Sam Test"),
            ],
        )

        conn.executemany(
            """
            INSERT INTO checklist_items (trip_id, title, category, is_completed)
            VALUES (?, ?, ?, ?)
            """,
            [
                (t1, "Verify travel insurance coverage (Demo)", "prep", 1),
                (t1, "Download offline transit map", "gear", 1),
                (t1, "Pack light rain shell", "clothing", 0),
                (t1, "Confirm hotel check-in window", "prep", 1),
                (t1, "Pack universal power adapter", "gear", 0),
            ],
        )

        conn.executemany(
            """
            INSERT INTO trip_notes (trip_id, author, tag, content)
            VALUES (?, ?, ?, ?)
            """,
            [
                (t1, "Sam Test", "logistics", "Meet at Demo Hub Terminal 2 departure gate 90 minutes before boarding."),
                (t1, "Alex Demo", "dining", "Look for vegetarian noodle options near Demo Tea House."),
            ],
        )

        # Trip 2: Planning phase trip
        cur = conn.execute(
            """
            INSERT INTO trips (title, destination, country, start_date, end_date, status, budget, currency, travelers_count, policy_id, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Alpine Rail Loop (Test)",
                "Lucerne & Zermatt",
                "Switzerland",
                "2027-07-05",
                "2027-07-11",
                "planning",
                4200.0,
                "USD",
                3,
                flexible_policy_id,
                "Draft summer mountain rail itinerary for 3 demo travelers.",
            ),
        )
        t2 = cur.lastrowid

        conn.executemany(
            """
            INSERT INTO itinerary_items (trip_id, day_date, start_time, end_time, title, category, location, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (t2, "2027-07-05", "11:00", "13:00", "Lakefront Promenade & Old Town", "sightseeing", "Lucerne Center", "Easy orientation walk."),
                (t2, "2027-07-06", "09:15", "15:00", "Panoramic Mountain Rail Segment", "transport", "Alpine Pass", "Window seats preferred."),
                (t2, "2027-07-07", "10:00", "14:30", "Ridge Trail Hike", "activity", "Zermatt Valley", "Moderate elevation demo route."),
            ],
        )

        conn.executemany(
            """
            INSERT INTO bookings (trip_id, booking_type, provider, reference_code, status, start_date, end_date, location, cost, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (t2, "rail", "Demo Alpine Railways", "TEST-RL-512", "pending", "2027-07-05", "2027-07-11", "Scenic Loop", 480.0, "Awaiting group seat confirmation."),
                (t2, "hotel", "Example Mountain Lodge", "TEST-HTL-618", "confirmed", "2027-07-05", "2027-07-08", "Lucerne", 740.0, "3-night refundable booking."),
            ],
        )

        conn.executemany(
            """
            INSERT INTO expenses (trip_id, category, description, amount, expense_date, paid_by)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            [
                (t2, "lodging", "Lucerne lodge deposit", 740.0, "2027-02-18", "Jordan Sample"),
                (t2, "activities", "Cable car pass pre-order", 165.0, "2027-02-22", "Alex Demo"),
            ],
        )

        conn.executemany(
            """
            INSERT INTO checklist_items (trip_id, title, category, is_completed)
            VALUES (?, ?, ?, ?)
            """,
            [
                (t2, "Confirm scenic rail seat reservations", "prep", 0),
                (t2, "Pack hiking layers & trail shoes", "clothing", 0),
                (t2, "Charge camera batteries", "gear", 1),
            ],
        )

        conn.execute(
            """
            INSERT INTO trip_notes (trip_id, author, tag, content)
            VALUES (?, ?, ?, ?)
            """,
            (t2, "Jordan Sample", "budget", "Need pre-approval signoff before locking panoramic rail upgrade."),
        )

        # Trip 3: Completed sample trip
        cur = conn.execute(
            """
            INSERT INTO trips (title, destination, country, start_date, end_date, status, budget, currency, travelers_count, policy_id, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "Coastal Lisbon Retreat (Sample)",
                "Lisbon",
                "Portugal",
                "2026-09-12",
                "2026-09-17",
                "completed",
                2400.0,
                "USD",
                2,
                standard_policy_id,
                "Completed demo city break with coastal day trip.",
            ),
        )
        t3 = cur.lastrowid

        conn.executemany(
            """
            INSERT INTO itinerary_items (trip_id, day_date, start_time, end_time, title, category, location, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (t3, "2026-09-12", "16:00", "18:30", "Tram Ride & Viewpoint Terrace", "sightseeing", "Alfama", "Great sunset overlook."),
                (t3, "2026-09-14", "10:00", "16:00", "Coastal Rail Excursion", "activity", "Cascais Coast", "Full-day seaside walk."),
            ],
        )

        conn.executemany(
            """
            INSERT INTO bookings (trip_id, booking_type, provider, reference_code, status, start_date, end_date, location, cost, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (t3, "flight", "Sample Atlantic Air", "SMPL-FLT-801", "confirmed", "2026-09-12", "2026-09-17", "Demo Hub -> LIS", 890.0, "Completed flight."),
                (t3, "hotel", "Demo Tile Boutique", "SMPL-HTL-802", "confirmed", "2026-09-12", "2026-09-17", "Chiado", 780.0, "5 nights completed."),
            ],
        )

        conn.executemany(
            """
            INSERT INTO expenses (trip_id, category, description, amount, expense_date, paid_by)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            [
                (t3, "transport", "Atlantic flights", 890.0, "2026-08-01", "Alex Demo"),
                (t3, "lodging", "Boutique hotel stay", 780.0, "2026-08-05", "Alex Demo"),
                (t3, "dining", "Group seafood & cafe meals", 340.0, "2026-09-16", "Sam Test"),
                (t3, "activities", "Museum & tram passes", 120.0, "2026-09-15", "Sam Test"),
            ],
        )

        conn.executemany(
            """
            INSERT INTO checklist_items (trip_id, title, category, is_completed)
            VALUES (?, ?, ?, ?)
            """,
            [
                (t3, "Finalize expense reconciliation", "prep", 1),
                (t3, "Archive trip receipts", "general", 1),
            ],
        )

    return True
