import React from "react";
import {
  Calendar,
  CheckSquare,
  Compass,
  DollarSign,
  MapPin,
  ArrowRight,
} from "lucide-react";

const CATEGORY_LABELS = {
  transport: "Transport",
  lodging: "Lodging",
  dining: "Dining",
  activities: "Activities",
  other: "Other",
};

function formatCurrency(value, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function DashboardView({ dashboard, onOpenTrip, onNavigateTrips }) {
  if (!dashboard) return null;

  const budgetPct =
    dashboard.total_budget > 0
      ? Math.min(100, Math.round((dashboard.total_spent / dashboard.total_budget) * 100))
      : 0;

  const checklistPct =
    dashboard.checklist_total > 0
      ? Math.round((dashboard.checklist_completed / dashboard.checklist_total) * 100)
      : 0;

  const maxCategorySpend = Math.max(
    1,
    ...Object.values(dashboard.category_spend || {})
  );

  return (
    <div>
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Total Trips</span>
            <Compass size={18} />
          </div>
          <div className="kpi-value">{dashboard.total_trips}</div>
          <div className="kpi-meta">
            {dashboard.active_trips} active · {dashboard.completed_trips} completed
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Total Budget</span>
            <DollarSign size={18} />
          </div>
          <div className="kpi-value">{formatCurrency(dashboard.total_budget)}</div>
          <div className="kpi-meta">
            {formatCurrency(dashboard.total_spent)} spent ({budgetPct}%)
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Remaining Budget</span>
            <Calendar size={18} />
          </div>
          <div className="kpi-value">
            {formatCurrency(Math.max(0, dashboard.total_budget - dashboard.total_spent))}
          </div>
          <div className="kpi-meta">Across all planned & active trips</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Checklist Readiness</span>
            <CheckSquare size={18} />
          </div>
          <div className="kpi-value">{checklistPct}%</div>
          <div className="kpi-meta">
            {dashboard.checklist_completed} of {dashboard.checklist_total} tasks ready
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Upcoming & Active Trips</h2>
            <button className="btn btn-secondary btn-sm" onClick={onNavigateTrips}>
              View All <ArrowRight size={14} />
            </button>
          </div>

          {dashboard.upcoming_trips.length === 0 ? (
            <div className="empty-state">
              No active or upcoming trips yet. Create a new trip to get started.
            </div>
          ) : (
            <div className="stack">
              {dashboard.upcoming_trips.map((trip) => {
                const ratio =
                  trip.budget > 0
                    ? Math.min(100, Math.round((trip.total_spent / trip.budget) * 100))
                    : 0;
                return (
                  <div key={trip.id} className="list-row">
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <strong>{trip.title}</strong>
                        <span className={`badge badge-${trip.status}`}>
                          {trip.status.replace("_", " ")}
                        </span>
                      </div>
                      <div className="trip-meta-row" style={{ marginTop: 6 }}>
                        <span className="trip-meta-item">
                          <MapPin size={14} />
                          {trip.destination}
                          {trip.country ? `, ${trip.country}` : ""}
                        </span>
                        <span className="trip-meta-item">
                          <Calendar size={14} />
                          {trip.start_date} → {trip.end_date}
                        </span>
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "0.78rem",
                            color: "var(--ink-muted)",
                            marginBottom: 4,
                          }}
                        >
                          <span>
                            Spent {formatCurrency(trip.total_spent, trip.currency)} of{" "}
                            {formatCurrency(trip.budget, trip.currency)}
                          </span>
                          <span>{ratio}%</span>
                        </div>
                        <div className="progress-track">
                          <div
                            className={`progress-fill ${
                              trip.total_spent > trip.budget ? "over" : ""
                            }`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenTrip(trip.id)}
                    >
                      Open
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <div className="section-header">
              <h2 className="section-title">Spend by Category</h2>
            </div>
            {Object.keys(dashboard.category_spend || {}).length === 0 ? (
              <div className="empty-state">No expenses recorded yet.</div>
            ) : (
              <div className="stack">
                {Object.entries(dashboard.category_spend).map(([category, amount]) => {
                  const pct = Math.round((amount / maxCategorySpend) * 100);
                  return (
                    <div key={category}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "0.86rem",
                          marginBottom: 5,
                        }}
                      >
                        <span>{CATEGORY_LABELS[category] || category}</span>
                        <strong>{formatCurrency(amount)}</strong>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="section-header">
              <h2 className="section-title">Next Itinerary Highlights</h2>
            </div>
            {dashboard.upcoming_itinerary.length === 0 ? (
              <div className="empty-state">No scheduled activities yet.</div>
            ) : (
              <div className="stack">
                {dashboard.upcoming_itinerary.map((item) => (
                  <div key={item.id} className="list-row">
                    <div>
                      <strong>{item.title}</strong>
                      <div className="kpi-meta" style={{ marginTop: 3 }}>
                        {item.day_date} · {item.start_time} · {item.trip_destination}
                      </div>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenTrip(item.trip_id)}
                    >
                      Trip
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
