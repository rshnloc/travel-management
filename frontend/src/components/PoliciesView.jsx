import React, { useState } from "react";
import { Plus, Shield, Trash2 } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export default function PoliciesView({ policies, onAddPolicy, onDeletePolicy }) {
  const [form, setForm] = useState({
    name: "",
    tier: "standard",
    max_lodging_per_night: 220,
    max_daily_dining: 85,
    max_trip_budget: 4500,
    require_preapproval: false,
    notes: "",
  });
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await onAddPolicy({
        ...form,
        max_lodging_per_night: Number(form.max_lodging_per_night) || 0,
        max_daily_dining: Number(form.max_daily_dining) || 0,
        max_trip_budget: Number(form.max_trip_budget) || 0,
      });
      setForm({
        name: "",
        tier: "standard",
        max_lodging_per_night: 220,
        max_daily_dining: 85,
        max_trip_budget: 4500,
        require_preapproval: false,
        notes: "",
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="two-col">
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Demo Travel Policies & Per-Diem Rules</h2>
          <span className="badge badge-in_progress">Synthetic Caps</span>
        </div>

        {policies.length === 0 ? (
          <div className="empty-state">No travel policies defined yet.</div>
        ) : (
          <div className="stack">
            {policies.map((p) => (
              <div key={p.id} className="list-row">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <Shield size={16} />
                    <strong>{p.name}</strong>
                    <span className="badge badge-booked">{p.tier.replace("_", " ")}</span>
                    {p.require_preapproval && (
                      <span className="badge badge-pending">Pre-approval Required</span>
                    )}
                  </div>
                  <div className="trip-meta-row" style={{ marginTop: 6 }}>
                    <span>Lodging Cap: {formatCurrency(p.max_lodging_per_night)}/night</span>
                    <span>Dining Cap: {formatCurrency(p.max_daily_dining)}/day</span>
                    <span>Max Trip Budget: {formatCurrency(p.max_trip_budget)}</span>
                  </div>
                  {p.notes && (
                    <div className="kpi-meta" style={{ marginTop: 6 }}>
                      {p.notes}
                    </div>
                  )}
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDeletePolicy(p.id)}
                  title="Delete policy"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Create Travel Policy</h3>
        </div>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label>Policy Name</label>
            <input
              className="input"
              required
              placeholder="e.g. Regional Workshop Policy (Demo)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Tier</label>
              <select
                className="select"
                value={form.tier}
                onChange={(e) => setForm({ ...form, tier: e.target.value })}
              >
                <option value="standard">Standard</option>
                <option value="flexible">Flexible</option>
                <option value="executive_demo">Executive Demo</option>
              </select>
            </div>
            <div className="field">
              <label>Max Trip Budget (USD)</label>
              <input
                className="input"
                type="number"
                min="0"
                step="100"
                value={form.max_trip_budget}
                onChange={(e) => setForm({ ...form, max_trip_budget: e.target.value })}
              />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Lodging Cap / Night</label>
              <input
                className="input"
                type="number"
                min="0"
                step="10"
                value={form.max_lodging_per_night}
                onChange={(e) => setForm({ ...form, max_lodging_per_night: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Daily Dining Cap</label>
              <input
                className="input"
                type="number"
                min="0"
                step="5"
                value={form.max_daily_dining}
                onChange={(e) => setForm({ ...form, max_daily_dining: e.target.value })}
              />
            </div>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.require_preapproval}
              onChange={(e) => setForm({ ...form, require_preapproval: e.target.checked })}
            />
            <span style={{ fontSize: "0.88rem" }}>Require pre-approval while in planning</span>
          </label>
          <div className="field">
            <label>Policy Notes</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Synthetic policy guidance"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} /> Add Policy
          </button>
        </form>
      </div>
    </div>
  );
}
