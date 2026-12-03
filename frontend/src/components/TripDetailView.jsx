import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ListChecks,
  MapPin,
  MessageSquare,
  Plane,
  ShieldCheck,
  Users,
} from "lucide-react";
import { api } from "../api";
import { calculateTripDays, formatCurrency, formatStatusLabel } from "../utils/formatters";
import ItineraryTab from "./trip/ItineraryTab";
import BookingsTab from "./trip/BookingsTab";
import ExpensesTab from "./trip/ExpensesTab";
import ChecklistTab from "./trip/ChecklistTab";
import NotesTab from "./trip/NotesTab";

export default function TripDetailView({
  trip,
  travelers,
  onBack,
  onEditTrip,
  onOpenCloneModal,
  onAddItinerary,
  onUpdateItinerary,
  onDeleteItinerary,
  onAddBooking,
  onUpdateBookingStatus,
  onDeleteBooking,
  onAddExpense,
  onDeleteExpense,
  onAddChecklist,
  onToggleChecklist,
  onDeleteChecklist,
  onAddNote,
  onDeleteNote,
}) {
  const [activeTab, setActiveTab] = useState("itinerary");
  const [formError, setFormError] = useState("");

  const durationDays = calculateTripDays(trip.start_date, trip.end_date);
  const budgetRatio =
    trip.budget > 0
      ? Math.min(100, Math.round((trip.total_spent / trip.budget) * 100))
      : 0;

  return (
    <div>
      <div className="topbar" style={{ marginBottom: 16 }}>
        <button className="btn btn-secondary btn-sm" onClick={onBack}>
          <ArrowLeft size={15} /> Back to Trips
        </button>

        <div className="topbar-actions">
          <a
            className="btn btn-secondary btn-sm"
            href={api.exportTripUrl(trip.id, "markdown")}
            download={`trip-${trip.id}-packet.md`}
            style={{ textDecoration: "none" }}
          >
            <Download size={15} /> Export Packet (.md)
          </a>
          <button className="btn btn-secondary btn-sm" onClick={() => onOpenCloneModal(trip)}>
            <Copy size={15} /> Clone Trip
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => onEditTrip(trip)}>
            <Edit3 size={15} /> Edit Trip Details
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h2 style={{ margin: 0, fontSize: "1.45rem" }}>{trip.title}</h2>
              <span className={`badge badge-${trip.status}`}>
                {formatStatusLabel(trip.status)}
              </span>
            </div>
            <div className="trip-meta-row" style={{ marginTop: 8 }}>
              <span className="trip-meta-item">
                <MapPin size={15} />
                {trip.destination}
                {trip.country ? `, ${trip.country}` : ""}
              </span>
              <span className="trip-meta-item">
                <Calendar size={15} />
                {trip.start_date} → {trip.end_date} ({durationDays} days)
              </span>
              <span className="trip-meta-item">
                <Users size={15} />
                {trip.travelers_count} travelers
              </span>
            </div>
            {trip.notes && (
              <p style={{ margin: "10px 0 0", color: "var(--ink-muted)", fontSize: "0.92rem" }}>
                {trip.notes}
              </p>
            )}
          </div>

          <div style={{ minWidth: 240 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.86rem",
                marginBottom: 6,
              }}
            >
              <span>Budget Utilization</span>
              <strong>{budgetRatio}%</strong>
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill ${trip.total_spent > trip.budget ? "over" : ""}`}
                style={{ width: `${budgetRatio}%` }}
              />
            </div>
            <div className="kpi-meta" style={{ marginTop: 6 }}>
              {formatCurrency(trip.total_spent, trip.currency)} spent of{" "}
              {formatCurrency(trip.budget, trip.currency)}
            </div>
          </div>
        </div>

        {trip.compliance && (
          <div
            className={`policy-strip ${trip.compliance.compliant ? "ok" : "warn"}`}
            style={{ marginTop: 16 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {trip.compliance.compliant ? (
                <ShieldCheck size={17} />
              ) : (
                <AlertTriangle size={17} />
              )}
              <strong>Policy ({trip.compliance.policy_name}):</strong>
              <span>
                {trip.compliance.compliant
                  ? "Within demo policy thresholds."
                  : trip.compliance.warnings.join(" ")}
              </span>
            </div>
            <span className="kpi-meta">
              Lodging avg: {formatCurrency(trip.compliance.lodging_per_night, trip.currency)}/night
              · Dining avg: {formatCurrency(trip.compliance.daily_dining_avg, trip.currency)}/day
            </span>
          </div>
        )}
      </div>

      <div className="tabs-bar">
        <button
          className={`tab-btn ${activeTab === "itinerary" ? "active" : ""}`}
          onClick={() => setActiveTab("itinerary")}
        >
          <Calendar size={16} /> Itinerary ({trip.itinerary.length})
        </button>
        <button
          className={`tab-btn ${activeTab === "bookings" ? "active" : ""}`}
          onClick={() => setActiveTab("bookings")}
        >
          <Plane size={16} /> Bookings ({trip.bookings.length})
        </button>
        <button
          className={`tab-btn ${activeTab === "expenses" ? "active" : ""}`}
          onClick={() => setActiveTab("expenses")}
        >
          <CreditCard size={16} /> Budget & Expenses ({trip.expenses.length})
        </button>
        <button
          className={`tab-btn ${activeTab === "checklist" ? "active" : ""}`}
          onClick={() => setActiveTab("checklist")}
        >
          <ListChecks size={16} /> Checklist ({trip.checklist_done}/{trip.checklist_total})
        </button>
        <button
          className={`tab-btn ${activeTab === "notes" ? "active" : ""}`}
          onClick={() => setActiveTab("notes")}
        >
          <MessageSquare size={16} /> Notes ({(trip.trip_notes || []).length})
        </button>
      </div>

      {formError && <div className="error-box">{formError}</div>}

      {activeTab === "itinerary" && (
        <ItineraryTab
          trip={trip}
          onAddItinerary={onAddItinerary}
          onUpdateItinerary={onUpdateItinerary}
          onDeleteItinerary={onDeleteItinerary}
          onError={setFormError}
        />
      )}

      {activeTab === "bookings" && (
        <BookingsTab
          trip={trip}
          onAddBooking={onAddBooking}
          onUpdateBookingStatus={onUpdateBookingStatus}
          onDeleteBooking={onDeleteBooking}
          onError={setFormError}
        />
      )}

      {activeTab === "expenses" && (
        <ExpensesTab
          trip={trip}
          travelers={travelers}
          onAddExpense={onAddExpense}
          onDeleteExpense={onDeleteExpense}
          onError={setFormError}
        />
      )}

      {activeTab === "checklist" && (
        <ChecklistTab
          trip={trip}
          onAddChecklist={onAddChecklist}
          onToggleChecklist={onToggleChecklist}
          onDeleteChecklist={onDeleteChecklist}
          onError={setFormError}
        />
      )}

      {activeTab === "notes" && (
        <NotesTab
          trip={trip}
          travelers={travelers}
          onAddNote={onAddNote}
          onDeleteNote={onDeleteNote}
          onError={setFormError}
        />
      )}
    </div>
  );
}
