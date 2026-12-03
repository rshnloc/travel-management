import React, { useState } from "react";
import { X } from "lucide-react";

export default function TripModal({ initialTrip, policies = [], onClose, onSave }) {
  const isEditing = Boolean(initialTrip && initialTrip.id);
  const [form, setForm] = useState({
    title: initialTrip?.title || "",
    destination: initialTrip?.destination || "",
    country: initialTrip?.country || "",
    start_date: initialTrip?.start_date || "2027-05-01",
    end_date: initialTrip?.end_date || "2027-05-06",
    status: initialTrip?.status || "planning",
    budget: initialTrip?.budget ?? 2500,
    currency: initialTrip?.currency || "USD",
    travelers_count: initialTrip?.travelers_count ?? 2,
    policy_id: initialTrip?.policy_id ?? (policies[0]?.id || ""),
    notes: initialTrip?.notes || "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onSave({
        ...form,
        budget: Number(form.budget) || 0,
        travelers_count: Number(form.travelers_count) || 1,
        policy_id: form.policy_id ? Number(form.policy_id) : null,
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
          <h2 className="section-title">
            {isEditing ? "Edit Trip" : "Create New Trip (Demo)"}
          </h2>
          <button className="btn btn-secondary btn-sm" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label>Trip Title</label>
            <input
              className="input"
              required
              placeholder="e.g. Northern Coast Showcase (Demo)"
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Destination City / Region</label>
              <input
                className="input"
                required
                placeholder="e.g. Vancouver"
                value={form.destination}
                onChange={(e) => updateField("destination", e.target.value)}
              />
            </div>
            <div className="field">
              <label>Country</label>
              <input
                className="input"
                placeholder="e.g. Canada"
                value={form.country}
                onChange={(e) => updateField("country", e.target.value)}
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
                onChange={(e) => updateField("start_date", e.target.value)}
              />
            </div>
            <div className="field">
              <label>End Date</label>
              <input
                className="input"
                type="date"
                required
                value={form.end_date}
                onChange={(e) => updateField("end_date", e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Status</label>
              <select
                className="select"
                value={form.status}
                onChange={(e) => updateField("status", e.target.value)}
              >
                <option value="planning">Planning</option>
                <option value="booked">Booked</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="field">
              <label>Budget</label>
              <input
                className="input"
                type="number"
                min="0"
                step="50"
                value={form.budget}
                onChange={(e) => updateField("budget", e.target.value)}
              />
            </div>
            <div className="field">
              <label>Currency</label>
              <select
                className="select"
                value={form.currency}
                onChange={(e) => updateField("currency", e.target.value)}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="JPY">JPY</option>
                <option value="CHF">CHF</option>
                <option value="CAD">CAD</option>
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Travelers</label>
              <input
                className="input"
                type="number"
                min="1"
                max="50"
                value={form.travelers_count}
                onChange={(e) => updateField("travelers_count", e.target.value)}
              />
            </div>
            <div className="field">
              <label>Travel Policy</label>
              <select
                className="select"
                value={form.policy_id}
                onChange={(e) => updateField("policy_id", e.target.value)}
              >
                <option value="">No policy assigned</option>
                {policies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label>Notes</label>
            <textarea
              className="textarea"
              rows={3}
              placeholder="Demo trip notes (avoid real personal or confidential details)"
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create Trip"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
