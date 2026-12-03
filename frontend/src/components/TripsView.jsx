import React from "react";
import {
  Calendar,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";

const STATUS_OPTIONS = [
  { id: "all", label: "All" },
  { id: "planning", label: "Planning" },
  { id: "booked", label: "Booked" },
  { id: "in_progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
];

function formatMoney(amount, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export default function TripsView({
  trips,
  statusFilter,
  searchQuery,
  onStatusChange,
  onSearchChange,
  onOpenTrip,
  onNewTrip,
  onEditTrip,
  onDeleteTrip,
}) {
  return (
    <div>
      <div className="filter-bar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search by trip title, city, or country..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="pill-tabs">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              className={`pill-tab ${statusFilter === opt.id ? "active" : ""}`}
              onClick={() => onStatusChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button className="btn btn-primary" onClick={onNewTrip}>
          <Plus size={16} /> New Trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="card empty-state">
          <p>No trips match your current filter.</p>
          <button className="btn btn-primary" onClick={onNewTrip}>
            <Plus size={16} /> Create Trip
          </button>
        </div>
      ) : (
        <div className="trip-grid">
          {trips.map((trip) => {
            const pct =
              trip.budget > 0
                ? Math.min(100, Math.round((trip.total_spent / trip.budget) * 100))
                : 0;
            return (
              <div key={trip.id} className="card trip-card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.08rem" }}>{trip.title}</h3>
                    <div className="trip-meta-row" style={{ marginTop: 6 }}>
                      <span className="trip-meta-item">
                        <MapPin size={14} />
                        {trip.destination}
                        {trip.country ? `, ${trip.country}` : ""}
                      </span>
                    </div>
                  </div>
                  <span className={`badge badge-${trip.status}`}>
                    {trip.status.replace("_", " ")}
                  </span>
                </div>

                <div className="trip-meta-row">
                  <span className="trip-meta-item">
                    <Calendar size={14} />
                    {trip.start_date} → {trip.end_date}
                  </span>
                  <span className="trip-meta-item">
                    <Users size={14} />
                    {trip.travelers_count} travelers
                  </span>
                </div>

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.82rem",
                      color: "var(--ink-muted)",
                      marginBottom: 5,
                    }}
                  >
                    <span>
                      {formatMoney(trip.total_spent, trip.currency)} /{" "}
                      {formatMoney(trip.budget, trip.currency)}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${
                        trip.total_spent > trip.budget ? "over" : ""
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "0.82rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  <span className="trip-meta-item">
                    <CheckCircle2 size={14} />
                    {trip.checklist_done}/{trip.checklist_total} checklist ·{" "}
                    {trip.itinerary_count} activities
                  </span>
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onOpenTrip(trip.id)}
                  >
                    Manage Workspace
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onEditTrip(trip)}
                    title="Edit trip"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDeleteTrip(trip.id)}
                    title="Delete trip"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
