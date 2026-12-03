import React, { useMemo, useState } from "react";
import { CheckSquare, Plus, Trash2 } from "lucide-react";
import { CHECKLIST_CATEGORY_LABELS } from "../../utils/formatters";

const PRESET_TASKS = [
  { title: "Verify return transit schedule", category: "prep" },
  { title: "Pack weatherproof outer layer", category: "clothing" },
  { title: "Pack charging cables & adapter", category: "gear" },
];

export default function ChecklistTab({
  trip,
  onAddChecklist,
  onToggleChecklist,
  onDeleteChecklist,
  onError,
}) {
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({
    title: "",
    category: "prep",
  });

  const filteredItems = useMemo(() => {
    const items = trip.checklist || [];
    if (filter === "pending") return items.filter((i) => !i.is_completed);
    if (filter === "completed") return items.filter((i) => i.is_completed);
    return items;
  }, [trip.checklist, filter]);

  async function handleSubmit(e) {
    e.preventDefault();
    onError("");
    try {
      await onAddChecklist(trip.id, form);
      setForm((prev) => ({ ...prev, title: "" }));
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleAddPreset(preset) {
    onError("");
    try {
      await onAddChecklist(trip.id, preset);
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="two-col">
      <div className="card">
        <div className="section-header">
          <div>
            <h3 className="section-title">Packing & Pre-Trip Checklist</h3>
            <span className="kpi-meta">
              {trip.checklist_done} of {trip.checklist_total} completed
            </span>
          </div>
          <select
            className="select"
            style={{ width: "auto", padding: "5px 10px", fontSize: "0.84rem" }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Items</option>
            <option value="pending">Remaining</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {filteredItems.length === 0 ? (
          <div className="empty-state">No checklist items match this filter.</div>
        ) : (
          <div className="stack">
            {filteredItems.map((item) => (
              <div key={item.id} className="list-row" style={{ alignItems: "center" }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    cursor: "pointer",
                    flex: 1,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={item.is_completed}
                    onChange={(e) =>
                      onToggleChecklist(item.id, e.target.checked).catch((err) =>
                        onError(err.message)
                      )
                    }
                  />
                  <span
                    style={{
                      textDecoration: item.is_completed ? "line-through" : "none",
                      color: item.is_completed ? "var(--ink-muted)" : "var(--ink)",
                      fontWeight: 500,
                    }}
                  >
                    {item.title}
                  </span>
                  <span className="badge badge-planning">
                    {CHECKLIST_CATEGORY_LABELS[item.category] || item.category}
                  </span>
                </label>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDeleteChecklist(item.id).catch((err) => onError(err.message))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="stack">
        <div className="card">
          <div className="section-header">
            <h3 className="section-title">Add Checklist Item</h3>
          </div>
          <form className="stack" onSubmit={handleSubmit}>
            <div className="field">
              <label>Item / Task</label>
              <input
                className="input"
                required
                placeholder="e.g. Pack power bank"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="prep">Preparation</option>
                <option value="clothing">Clothing</option>
                <option value="gear">Gear & Tech</option>
                <option value="general">General</option>
              </select>
            </div>
            <button className="btn btn-primary" type="submit">
              <CheckSquare size={16} /> Add Item
            </button>
          </form>
        </div>

        <div className="card">
          <div className="section-header">
            <h3 className="section-title">Quick-Add Demo Presets</h3>
          </div>
          <div className="stack">
            {PRESET_TASKS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ justifyContent: "space-between" }}
                onClick={() => handleAddPreset(preset)}
              >
                <span>{preset.title}</span>
                <Plus size={14} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
