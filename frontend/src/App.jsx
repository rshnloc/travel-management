import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Compass,
  LayoutDashboard,
  Map,
  Plus,
  RotateCcw,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import { api } from "./api";
import { addDaysToIso } from "./utils/formatters";
import DashboardView from "./components/DashboardView";
import TripsView from "./components/TripsView";
import TripDetailView from "./components/TripDetailView";
import TravelersView from "./components/TravelersView";
import AnalyticsView from "./components/AnalyticsView";
import GuidesView from "./components/GuidesView";
import PoliciesView from "./components/PoliciesView";
import TripModal from "./components/TripModal";
import CloneTripModal from "./components/CloneTripModal";
import Toast from "./components/Toast";

export default function App() {
  const [view, setView] = useState("dashboard");
  const [selectedTripId, setSelectedTripId] = useState(null);

  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [travelers, setTravelers] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [guides, setGuides] = useState([]);

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [modalTrip, setModalTrip] = useState(undefined);
  const [cloneModalTrip, setCloneModalTrip] = useState(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadOverviewAndTrips = useCallback(async () => {
    const [dashData, analyticsData, tripsData, travelersData, policiesData, guidesData] =
      await Promise.all([
        api.getDashboard(),
        api.getAnalytics(),
        api.listTrips({ status: statusFilter, search: searchQuery }),
        api.listTravelers(),
        api.listPolicies(),
        api.listGuides(),
      ]);
    setDashboard(dashData);
    setAnalytics(analyticsData);
    setTrips(tripsData);
    setTravelers(travelersData);
    setPolicies(policiesData);
    setGuides(guidesData);
  }, [statusFilter, searchQuery]);

  const loadTripDetail = useCallback(async (tripId) => {
    if (!tripId) {
      setSelectedTrip(null);
      return;
    }
    const detail = await api.getTrip(tripId);
    setSelectedTrip(detail);
  }, []);

  const refreshAll = useCallback(
    async (tripIdOverride = selectedTripId) => {
      setError("");
      try {
        await loadOverviewAndTrips();
        if (tripIdOverride) {
          await loadTripDetail(tripIdOverride);
        }
      } catch (err) {
        setError(err.message || "Failed to connect to Python backend.");
      } finally {
        setLoading(false);
      }
    },
    [loadOverviewAndTrips, loadTripDetail, selectedTripId]
  );

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  async function handleOpenTrip(tripId) {
    setSelectedTripId(tripId);
    setView("trip_detail");
    try {
      await loadTripDetail(tripId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveTrip(payload) {
    if (modalTrip && modalTrip.id) {
      await api.updateTrip(modalTrip.id, payload);
      await refreshAll(selectedTripId);
      showToast("Trip updated.");
    } else {
      const created = await api.createTrip(payload);
      await refreshAll(created.id);
      setSelectedTripId(created.id);
      setView("trip_detail");
      showToast("Trip created.");
    }
  }

  async function handleCloneTrip(tripId, payload) {
    const cloned = await api.cloneTrip(tripId, payload);
    await refreshAll(cloned.id);
    setSelectedTripId(cloned.id);
    setView("trip_detail");
    showToast("Trip cloned to new dates.");
  }

  async function handleDeleteTrip(tripId) {
    await api.deleteTrip(tripId);
    if (selectedTripId === tripId) {
      setSelectedTripId(null);
      setSelectedTrip(null);
      setView("trips");
    }
    await refreshAll(null);
    showToast("Trip deleted.");
  }

  async function handleResetDemo() {
    await api.resetDemo();
    setSelectedTripId(null);
    setSelectedTrip(null);
    setView("dashboard");
    await refreshAll(null);
    showToast("Synthetic demo data restored.");
  }

  function handlePlanFromGuide(guide) {
    const defaultStart = "2027-06-01";
    const defaultEnd = addDaysToIso(defaultStart, Math.max(1, guide.suggested_days) - 1);
    setModalTrip({
      title: `${guide.city} Showcase (Demo)`,
      destination: guide.city,
      country: guide.country,
      start_date: defaultStart,
      end_date: defaultEnd,
      status: "planning",
      budget: Math.round(guide.suggested_days * guide.estimated_daily_budget),
      currency: guide.currency || "USD",
      travelers_count: 2,
      policy_id: policies[0]?.id || "",
      notes: guide.highlights || "",
    });
  }

  const pageMeta = {
    dashboard: {
      title: "Travel Operations Overview",
      subtitle: "Track itineraries, bookings, budgets, and readiness across demo trips.",
    },
    trips: {
      title: "Trips & Itineraries",
      subtitle: "Filter, create, clone, and manage end-to-end travel plans.",
    },
    trip_detail: {
      title: selectedTrip?.title || "Trip Workspace",
      subtitle: "Coordinate schedule, reservations, budget expenses, checklist, and notes.",
    },
    analytics: {
      title: "Analytics & Budget Forecasting",
      subtitle: "Review spend trends, destination utilization, currency estimates, and compliance.",
    },
    guides: {
      title: "Destination Guides (Demo)",
      subtitle: "Browse curated synthetic destination briefs and launch new trips from templates.",
    },
    policies: {
      title: "Travel Policies & Per-Diem Rules",
      subtitle: "Configure synthetic lodging, dining, and budget caps for automated trip checks.",
    },
    travelers: {
      title: "Travelers Directory (Demo)",
      subtitle: "Synthetic test profiles for trip assignments — no personal or confidential data.",
    },
  }[view];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Compass size={22} />
          </div>
          <div>
            <div className="brand-title">AtlasTrail</div>
            <div className="brand-sub">Python + React JS</div>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-btn ${view === "dashboard" ? "active" : ""}`}
            onClick={() => setView("dashboard")}
          >
            <LayoutDashboard size={18} /> Dashboard
          </button>
          <button
            className={`nav-btn ${
              view === "trips" || view === "trip_detail" ? "active" : ""
            }`}
            onClick={() => setView("trips")}
          >
            <Map size={18} /> Trips
          </button>
          <button
            className={`nav-btn ${view === "analytics" ? "active" : ""}`}
            onClick={() => setView("analytics")}
          >
            <BarChart3 size={18} /> Analytics
          </button>
          <button
            className={`nav-btn ${view === "guides" ? "active" : ""}`}
            onClick={() => setView("guides")}
          >
            <BookOpen size={18} /> Destination Guides
          </button>
          <button
            className={`nav-btn ${view === "policies" ? "active" : ""}`}
            onClick={() => setView("policies")}
          >
            <Shield size={18} /> Travel Policies
          </button>
          <button
            className={`nav-btn ${view === "travelers" ? "active" : ""}`}
            onClick={() => setView("travelers")}
          >
            <Users size={18} /> Demo Travelers
          </button>
        </nav>

        <div className="sidebar-footer">
          <strong>Local Demo Mode</strong>
          No credentials, tokens, or real PII stored. Uses local SQLite storage with synthetic
          @example.com demo records.
        </div>
      </aside>

      <main className="main-area">
        <div className="demo-banner">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={17} />
            <span>
              <strong>Demo Environment:</strong> Use placeholder names,{" "}
              <code>@example.com</code> emails, and sample locations only.
            </span>
          </span>
          <button className="btn btn-secondary btn-sm" onClick={handleResetDemo}>
            <RotateCcw size={14} /> Reset Demo Data
          </button>
        </div>

        <header className="topbar">
          <div>
            <h1 className="page-title">{pageMeta.title}</h1>
            <p className="page-subtitle">{pageMeta.subtitle}</p>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-primary" onClick={() => setModalTrip(null)}>
              <Plus size={16} /> New Trip
            </button>
          </div>
        </header>

        {error && <div className="error-box">{error}</div>}

        {loading ? (
          <div className="card empty-state">Loading travel workspace...</div>
        ) : (
          <>
            {view === "dashboard" && (
              <DashboardView
                dashboard={dashboard}
                onOpenTrip={handleOpenTrip}
                onNavigateTrips={() => setView("trips")}
              />
            )}

            {view === "trips" && (
              <TripsView
                trips={trips}
                statusFilter={statusFilter}
                searchQuery={searchQuery}
                onStatusChange={setStatusFilter}
                onSearchChange={setSearchQuery}
                onOpenTrip={handleOpenTrip}
                onNewTrip={() => setModalTrip(null)}
                onEditTrip={(trip) => setModalTrip(trip)}
                onDeleteTrip={handleDeleteTrip}
              />
            )}

            {view === "trip_detail" && selectedTrip && (
              <TripDetailView
                trip={selectedTrip}
                travelers={travelers}
                onBack={() => setView("trips")}
                onEditTrip={(trip) => setModalTrip(trip)}
                onOpenCloneModal={(trip) => setCloneModalTrip(trip)}
                onAddItinerary={async (tripId, payload) => {
                  await api.addItineraryItem(tripId, payload);
                  await refreshAll(tripId);
                  showToast("Itinerary item added.");
                }}
                onUpdateItinerary={async (itemId, payload) => {
                  await api.updateItineraryItem(itemId, payload);
                  await refreshAll(selectedTrip.id);
                  showToast("Itinerary item updated.");
                }}
                onDeleteItinerary={async (itemId) => {
                  await api.deleteItineraryItem(itemId);
                  await refreshAll(selectedTrip.id);
                }}
                onAddBooking={async (tripId, payload) => {
                  await api.addBooking(tripId, payload);
                  await refreshAll(tripId);
                  showToast("Booking added.");
                }}
                onUpdateBookingStatus={async (bookingId, status) => {
                  await api.updateBooking(bookingId, { status });
                  await refreshAll(selectedTrip.id);
                }}
                onDeleteBooking={async (bookingId) => {
                  await api.deleteBooking(bookingId);
                  await refreshAll(selectedTrip.id);
                }}
                onAddExpense={async (tripId, payload) => {
                  await api.addExpense(tripId, payload);
                  await refreshAll(tripId);
                  showToast("Expense logged.");
                }}
                onDeleteExpense={async (expenseId) => {
                  await api.deleteExpense(expenseId);
                  await refreshAll(selectedTrip.id);
                }}
                onAddChecklist={async (tripId, payload) => {
                  await api.addChecklistItem(tripId, payload);
                  await refreshAll(tripId);
                }}
                onToggleChecklist={async (itemId, isCompleted) => {
                  await api.toggleChecklistItem(itemId, isCompleted);
                  await refreshAll(selectedTrip.id);
                }}
                onDeleteChecklist={async (itemId) => {
                  await api.deleteChecklistItem(itemId);
                  await refreshAll(selectedTrip.id);
                }}
                onAddNote={async (tripId, payload) => {
                  await api.addTripNote(tripId, payload);
                  await refreshAll(tripId);
                  showToast("Trip note added.");
                }}
                onDeleteNote={async (noteId) => {
                  await api.deleteTripNote(noteId);
                  await refreshAll(selectedTrip.id);
                }}
              />
            )}

            {view === "analytics" && (
              <AnalyticsView analytics={analytics} onOpenTrip={handleOpenTrip} />
            )}

            {view === "guides" && (
              <GuidesView
                guides={guides}
                onCreateTripFromGuide={handlePlanFromGuide}
                onAddGuide={async (payload) => {
                  await api.createGuide(payload);
                  await refreshAll(selectedTripId);
                  showToast("Destination guide added.");
                }}
                onDeleteGuide={async (id) => {
                  await api.deleteGuide(id);
                  await refreshAll(selectedTripId);
                }}
              />
            )}

            {view === "policies" && (
              <PoliciesView
                policies={policies}
                onAddPolicy={async (payload) => {
                  await api.createPolicy(payload);
                  await refreshAll(selectedTripId);
                  showToast("Travel policy saved.");
                }}
                onDeletePolicy={async (id) => {
                  await api.deletePolicy(id);
                  await refreshAll(selectedTripId);
                }}
              />
            )}

            {view === "travelers" && (
              <TravelersView
                travelers={travelers}
                onAddTraveler={async (payload) => {
                  await api.createTraveler(payload);
                  await refreshAll(selectedTripId);
                  showToast("Demo traveler added.");
                }}
                onDeleteTraveler={async (id) => {
                  await api.deleteTraveler(id);
                  await refreshAll(selectedTripId);
                }}
              />
            )}
          </>
        )}

        {modalTrip !== undefined && (
          <TripModal
            initialTrip={modalTrip}
            policies={policies}
            onClose={() => setModalTrip(undefined)}
            onSave={handleSaveTrip}
          />
        )}

        {cloneModalTrip && (
          <CloneTripModal
            trip={cloneModalTrip}
            onClose={() => setCloneModalTrip(null)}
            onClone={handleCloneTrip}
          />
        )}

        <Toast message={toast} onDismiss={() => setToast("")} />
      </main>
    </div>
  );
}
