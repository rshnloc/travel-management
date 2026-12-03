import React, { useState } from "react";
import { Copy, X } from "lucide-react";
import { addDaysToIso, calculateTripDays } from "../utils/formatters";

export default function CloneTripModal({ trip, onClose, onClone }) {
  const durationDays = calculateTripDays(trip.start_date, trip.end_date);
  const defaultStart = "2027-09-01";
  const [title, setTitle] = useState(`${trip.title} (Copy)`);
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(addDaysToIso(defaultStart, durationDays - 1));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleStartChange(nextStart) {
    setStartDate(nextStart);
    setEndDate(addDaysToIso(nextStart, durationDays - 1));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onClone(trip.id, {
        title,
        start_date: startDate,
        end_date: endDate,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="section-header">
          <h2 className="section-title">Clone Trip Schedule & Checklist</h2>
          <button className="btn btn-secondary btn-sm" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        <p className="kpi-meta" style={{ marginTop: 0 }}>
          Duplicates itinerary items (shifted to your new start date) and resets checklist items
          for a fresh trip.
        </p>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label>New Trip Title</label>
            <input
              className="input"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label>New Start Date</label>
              <input
                className="input"
                type="date"
                required
                value={startDate}
                onChange={(e) => handleStartChange(e.target.value)}
              />
            </div>
            <div className="field">
              <label>New End Date</label>
              <input
                className="input"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Copy size={15} /> {submitting ? "Cloning..." : "Clone Trip"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
