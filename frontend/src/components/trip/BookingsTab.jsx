import React, { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";

export default function BookingsTab({
  trip,
  onAddBooking,
  onUpdateBookingStatus,
  onDeleteBooking,
  onError,
}) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [form, setForm] = useState({
    booking_type: "flight",
    provider: "",
    reference_code: "",
    status: "confirmed",
    start_date: trip.start_date,
    end_date: trip.end_date,
    location: "",
    cost: "",
    notes: "",
  });

  const filteredBookings = useMemo(() => {
    const rows = trip.bookings || [];
    if (typeFilter === "all") return rows;
    return rows.filter((b) => b.booking_type === typeFilter);
  }, [trip.bookings, typeFilter]);

  async function handleSubmit(e) {
    e.preventDefault();
    onError("");
    try {
      await onAddBooking(trip.id, {
        ...form,
        cost: Number(form.cost) || 0,
      });
      setForm((prev) => ({
        ...prev,
        provider: "",
        reference_code: "",
        location: "",
        cost: "",
        notes: "",
      }));
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="two-col">
      <div className="card">
        <div className="section-header">
          <div>
            <h3 className="section-title">Reservations & Bookings</h3>
            <span className="kpi-meta">
              Active Total: <strong>{formatCurrency(trip.bookings_cost, trip.currency)}</strong>
            </span>
          </div>
          <select
            className="select"
            style={{ width: "auto", padding: "5px 10px", fontSize: "0.84rem" }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Types</option>
            <option value="flight">Flights</option>
            <option value="hotel">Hotels</option>
            <option value="rail">Rail</option>
            <option value="car">Car</option>
            <option value="tour">Tours</option>
          </select>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="empty-state">No reservations match this filter.</div>
        ) : (
          <div className="stack">
            {filteredBookings.map((b) => (
              <div key={b.id} className="list-row">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong>{b.provider}</strong>
                    <span className="badge badge-in_progress">{b.booking_type}</span>
                    <span className={`badge badge-${b.status}`}>{b.status}</span>
                  </div>
                  <div className="kpi-meta" style={{ marginTop: 5 }}>
                    {b.reference_code ? `Ref: ${b.reference_code} · ` : ""}
                    {b.start_date}
                    {b.end_date ? ` → ${b.end_date}` : ""}
                    {b.location ? ` · ${b.location}` : ""}
                  </div>
                  {b.notes && (
                    <div className="kpi-meta" style={{ marginTop: 4 }}>
                      {b.notes}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong>{formatCurrency(b.cost, trip.currency)}</strong>
                  <select
                    className="select"
                    style={{ width: "auto", padding: "5px 8px", fontSize: "0.8rem" }}
                    value={b.status}
                    onChange={(e) =>
                      onUpdateBookingStatus(b.id, e.target.value).catch((err) => onError(err.message))
                    }
                  >
                    <option value="confirmed">confirmed</option>
                    <option value="pending">pending</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDeleteBooking(b.id).catch((err) => onError(err.message))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Add Demo Booking</h3>
        </div>
        <form className="stack" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label>Type</label>
              <select
                className="select"
                value={form.booking_type}
                onChange={(e) => setForm({ ...form, booking_type: e.target.value })}
              >
                <option value="flight">Flight</option>
                <option value="hotel">Hotel</option>
                <option value="rail">Rail</option>
                <option value="car">Car</option>
                <option value="tour">Tour</option>
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select
                className="select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>Provider (Demo)</label>
            <input
              className="input"
              required
              placeholder="e.g. Demo Air / Sample Suites"
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Demo Reference Code</label>
              <input
                className="input"
                placeholder="DEMO-101"
                value={form.reference_code}
                onChange={(e) => setForm({ ...form, reference_code: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Estimated Cost ({trip.currency})</label>
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                placeholder="450"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Start Date</label>
              <input
                className="input"
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </div>
            <div className="field">
              <label>End Date</label>
              <input
                className="input"
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label>Location / Route</label>
            <input
              className="input"
              placeholder="Demo Hub -> Destination"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Notes</label>
            <textarea
              className="textarea"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <button className="btn btn-primary" type="submit">
            <Plus size={16} /> Add Booking
          </button>
        </form>
      </div>
    </div>
  );
}
