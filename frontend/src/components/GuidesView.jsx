import React, { useState } from "react";
import { BookOpen, Calendar, Compass, Plus, Trash2 } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export default function GuidesView({
  guides,
  onCreateTripFromGuide,
  onAddGuide,
  onDeleteGuide,
}) {
  const [form, setForm] = useState({
    city: "",
    country: "",
    region: "",
    best_season: "Spring / Autumn",
    suggested_days: 5,
    estimated_daily_budget: 240,
    currency: "USD",
    transit_tips: "",
    highlights: "",
    sample_packing: "",
  });
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await onAddGuide({
        ...form,
        suggested_days: Number(form.suggested_days) || 5,
        estimated_daily_budget: Number(form.estimated_daily_budget) || 200,
      });
      setForm({
        city: "",
        country: "",
        region: "",
        best_season: "Spring / Autumn",
        suggested_days: 5,
        estimated_daily_budget: 240,
        currency: "USD",
        transit_tips: "",
        highlights: "",
        sample_packing: "",
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="two-col">
      <div className="stack">
        {guides.length === 0 ? (
          <div className="card empty-state">No destination guides added yet.</div>
        ) : (
          guides.map((g) => (
            <div key={g.id} className="card">
              <div className="section-header">
                <div>
                  <h3 className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Compass size={18} /> {g.city}, {g.country}
                  </h3>
                  <div className="trip-meta-row" style={{ marginTop: 4 }}>
                    {g.region && <span>{g.region}</span>}
                    {g.best_season && (
                      <span className="trip-meta-item">
                        <Calendar size={14} /> Best: {g.best_season}
                      </span>
                    )}
                    <span>
                      {g.suggested_days} days · Est.{" "}
                      {formatCurrency(g.estimated_daily_budget, g.currency)}/day
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onCreateTripFromGuide(g)}
                  >
                    <Plus size={14} /> Plan Trip
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDeleteGuide(g.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="stack" style={{ gap: 8, fontSize: "0.9rem" }}>
                {g.highlights && (
                  <div>
                    <strong>Highlights:</strong>{" "}
                    <span style={{ color: "var(--ink-muted)" }}>{g.highlights}</span>
                  </div>
                )}
                {g.transit_tips && (
                  <div>
                    <strong>Transit Tips:</strong>{" "}
                    <span style={{ color: "var(--ink-muted)" }}>{g.transit_tips}</span>
                  </div>
                )}
                {g.sample_packing && (
                  <div>
                    <strong>Sample Packing:</strong>{" "}
                    <span style={{ color: "var(--ink-muted)" }}>{g.sample_packing}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <div className="section-header">
          <h3 className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <BookOpen size={18} /> Add Destination Guide
          </h3>
        </div>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={handleSubmit} className="stack">
          <div className="form-grid">
            <div className="field">
              <label>City</label>
              <input
                className="input"
                required
                placeholder="e.g. Reykjavik"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Country</label>
              <input
                className="input"
                required
                placeholder="e.g. Iceland"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Region</label>
              <input
                className="input"
                placeholder="North Atlantic"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Best Season</label>
              <input
                className="input"
                value={form.best_season}
                onChange={(e) => setForm({ ...form, best_season: e.target.value })}
              />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Suggested Days</label>
              <input
                className="input"
                type="number"
                min="1"
                max="60"
                value={form.suggested_days}
                onChange={(e) => setForm({ ...form, suggested_days: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Daily Budget (USD)</label>
              <input
                className="input"
                type="number"
                min="0"
                step="10"
                value={form.estimated_daily_budget}
                onChange={(e) => setForm({ ...form, estimated_daily_budget: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label>Highlights</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Sample scenic routes and landmarks"
              value={form.highlights}
              onChange={(e) => setForm({ ...form, highlights: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Transit Tips</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Local shuttle or rail advice"
              value={form.transit_tips}
              onChange={(e) => setForm({ ...form, transit_tips: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Sample Packing List</label>
            <input
              className="input"
              placeholder="Thermal layers, waterproof boots"
              value={form.sample_packing}
              onChange={(e) => setForm({ ...form, sample_packing: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} /> Save Destination Guide
          </button>
        </form>
      </div>
    </div>
  );
}
