import React, { useMemo, useState } from "react";
import { Edit3, Plus, Trash2, X } from "lucide-react";

export default function ItineraryTab({
  trip,
  onAddItinerary,
  onUpdateItinerary,
  onDeleteItinerary,
  onError,
}) {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    day_date: trip.start_date,
    start_time: "09:30",
    end_time: "11:30",
    title: "",
    category: "activity",
    location: "",
    notes: "",
  });

  const filteredItems = useMemo(() => {
    const items = trip.itinerary || [];
    if (categoryFilter === "all") return items;
    return items.filter((item) => item.category === categoryFilter);
  }, [trip.itinerary, categoryFilter]);

  const groupedItinerary = useMemo(() => {
    const groups = {};
    for (const item of filteredItems) {
      if (!groups[item.day_date]) groups[item.day_date] = [];
      groups[item.day_date].push(item);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredItems]);

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      day_date: item.day_date,
      start_time: item.start_time || "09:00",
      end_time: item.end_time || "",
      title: item.title,
      category: item.category,
      location: item.location || "",
      notes: item.notes || "",
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm({
      day_date: trip.start_date,
      start_time: "09:30",
      end_time: "11:30",
      title: "",
      category: "activity",
      location: "",
      notes: "",
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    onError("");
    try {
      if (editingId) {
        await onUpdateItinerary(editingId, form);
        resetForm();
      } else {
        await onAddItinerary(trip.id, form);
        setForm((prev) => ({ ...prev, title: "", location: "", notes: "" }));
      }
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="two-col">
      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Day-by-Day Schedule</h3>
          <select
            className="select"
            style={{ width: "auto", padding: "5px 10px", fontSize: "0.84rem" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            <option value="activity">Activity</option>
            <option value="sightseeing">Sightseeing</option>
            <option value="dining">Dining</option>
            <option value="transport">Transport</option>
            <option value="lodging">Lodging</option>
          </select>
        </div>

        {groupedItinerary.length === 0 ? (
          <div className="empty-state">
            No itinerary items match this view. Add one using the form.
          </div>
        ) : (
          <div className="stack">
            {groupedItinerary.map(([date, items]) => (
              <div key={date} className="stack">
                <div className="day-divider">
                  <span>{date}</span>
                  <span>{items.length} scheduled</span>
                </div>
                {items.map((item) => (
                  <div key={item.id} className="list-row">
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <strong>{item.title}</strong>
                        <span className="badge badge-booked">{item.category}</span>
                      </div>
                      <div className="kpi-meta" style={{ marginTop: 4 }}>
                        {item.start_time}
                        {item.end_time ? ` – ${item.end_time}` : ""}
                        {item.location ? ` · ${item.location}` : ""}
                      </div>
                      {item.notes && (
                        <div className="kpi-meta" style={{ marginTop: 4 }}>
                          {item.notes}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => startEdit(item)}
                        title="Edit activity"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteItinerary(item.id).catch((err) => onError(err.message))}
                        title="Delete activity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-header">
          <h3 className="section-title">
            {editingId ? "Edit Itinerary Activity" : "Add Itinerary Activity"}
          </h3>
          {editingId && (
            <button className="btn btn-secondary btn-sm" type="button" onClick={resetForm}>
              <X size={14} /> Cancel
            </button>
          )}
        </div>

        <form className="stack" onSubmit={handleSubmit}>
          <div className="field">
            <label>Activity Title</label>
            <input
              className="input"
              required
              placeholder="e.g. Old Town Walking Tour"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Date</label>
              <input
                className="input"
                type="date"
                required
                value={form.day_date}
                onChange={(e) => setForm({ ...form, day_date: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="activity">Activity</option>
                <option value="sightseeing">Sightseeing</option>
                <option value="dining">Dining</option>
                <option value="transport">Transport</option>
                <option value="lodging">Lodging</option>
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Start Time</label>
              <input
                className="input"
                type="time"
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              />
            </div>
            <div className="field">
              <label>End Time</label>
              <input
                className="input"
                type="time"
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label>Location</label>
            <input
              className="input"
              placeholder="Sample District / Pier"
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
            <Plus size={16} /> {editingId ? "Update Activity" : "Add to Itinerary"}
          </button>
        </form>
      </div>
    </div>
  );
}
