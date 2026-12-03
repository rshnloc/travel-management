import React, { useState } from "react";
import { MessageSquarePlus, Trash2 } from "lucide-react";
import { NOTE_TAG_LABELS } from "../../utils/formatters";

export default function NotesTab({ trip, travelers, onAddNote, onDeleteNote, onError }) {
  const [form, setForm] = useState({
    author: travelers[0]?.display_name || "Sam Test",
    tag: "logistics",
    content: "",
  });

  async function handleSubmit(e) {
    e.preventDefault();
    onError("");
    try {
      await onAddNote(trip.id, form);
      setForm((prev) => ({ ...prev, content: "" }));
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="two-col">
      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Coordination Notes & Journal</h3>
          <span className="kpi-meta">{(trip.trip_notes || []).length} notes</span>
        </div>

        {(trip.trip_notes || []).length === 0 ? (
          <div className="empty-state">
            No coordination notes recorded yet. Add reminders or meetup notes on the right.
          </div>
        ) : (
          <div className="stack">
            {trip.trip_notes.map((note) => (
              <div key={note.id} className="list-row">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong>{note.author}</strong>
                    <span className="badge badge-in_progress">
                      {NOTE_TAG_LABELS[note.tag] || note.tag}
                    </span>
                    <span className="kpi-meta">{note.created_at}</span>
                  </div>
                  <p style={{ margin: "8px 0 0", fontSize: "0.92rem" }}>{note.content}</p>
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDeleteNote(note.id).catch((err) => onError(err.message))}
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
          <h3 className="section-title">Add Trip Note</h3>
        </div>
        <form className="stack" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label>Author (Demo)</label>
              <input
                className="input"
                required
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Tag</label>
              <select
                className="select"
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value })}
              >
                <option value="logistics">Logistics</option>
                <option value="dining">Dining</option>
                <option value="budget">Budget</option>
                <option value="safety">Safety</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>Note Content</label>
            <textarea
              className="textarea"
              rows={4}
              required
              placeholder="Share demo coordination details or route reminders..."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>
          <button className="btn btn-primary" type="submit">
            <MessageSquarePlus size={16} /> Post Note
          </button>
        </form>
      </div>
    </div>
  );
}
