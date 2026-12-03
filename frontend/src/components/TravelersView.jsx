import React, { useState } from "react";
import { Mail, MapPin, Plus, Trash2, Users } from "lucide-react";

export default function TravelersView({ travelers, onAddTraveler, onDeleteTraveler }) {
  const [form, setForm] = useState({
    display_name: "",
    role: "Demo Traveler",
    email: "",
    city_label: "",
    notes: "",
  });
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await onAddTraveler(form);
      setForm({
        display_name: "",
        role: "Demo Traveler",
        email: "",
        city_label: "",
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
          <h2 className="section-title">Demo Travelers Directory</h2>
          <span className="badge badge-in_progress">Synthetic Test Profiles</span>
        </div>

        {travelers.length === 0 ? (
          <div className="empty-state">No demo travelers added yet.</div>
        ) : (
          <div className="stack">
            {travelers.map((t) => (
              <div key={t.id} className="list-row">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Users size={16} />
                    <strong>{t.display_name}</strong>
                    <span className="badge badge-booked">{t.role}</span>
                  </div>
                  <div className="trip-meta-row" style={{ marginTop: 6 }}>
                    {t.email && (
                      <span className="trip-meta-item">
                        <Mail size={14} /> {t.email}
                      </span>
                    )}
                    {t.city_label && (
                      <span className="trip-meta-item">
                        <MapPin size={14} /> {t.city_label}
                      </span>
                    )}
                  </div>
                  {t.notes && (
                    <div className="kpi-meta" style={{ marginTop: 6 }}>
                      {t.notes}
                    </div>
                  )}
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDeleteTraveler(t.id)}
                  title="Remove demo profile"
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
          <h2 className="section-title">Add Demo Traveler</h2>
        </div>
        <p className="kpi-meta" style={{ marginTop: 0 }}>
          Use placeholder names, <code>@example.com</code> addresses, and sample cities only.
        </p>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label>Display Name (Demo)</label>
            <input
              className="input"
              required
              placeholder="e.g. Taylor Demo"
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Role</label>
            <input
              className="input"
              placeholder="e.g. Demo Coordinator"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Demo Email</label>
            <input
              className="input"
              type="email"
              placeholder="taylor.demo@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Sample Address / City</label>
            <input
              className="input"
              placeholder="400 Sample Ave, Demo City"
              value={form.city_label}
              onChange={(e) => setForm({ ...form, city_label: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Notes</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Synthetic test profile notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} /> Add Demo Profile
          </button>
        </form>
      </div>
    </div>
  );
}
