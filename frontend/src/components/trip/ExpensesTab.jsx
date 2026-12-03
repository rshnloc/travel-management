import React, { useMemo, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { api } from "../../api";
import { EXPENSE_CATEGORY_LABELS, formatCurrency } from "../../utils/formatters";

export default function ExpensesTab({
  trip,
  travelers,
  onAddExpense,
  onDeleteExpense,
  onError,
}) {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [form, setForm] = useState({
    category: "dining",
    description: "",
    amount: "",
    expense_date: trip.start_date,
    paid_by: travelers[0]?.display_name || "Alex Demo",
  });

  const filteredExpenses = useMemo(() => {
    const rows = trip.expenses || [];
    if (categoryFilter === "all") return rows;
    return rows.filter((e) => e.category === categoryFilter);
  }, [trip.expenses, categoryFilter]);

  const categorySummary = useMemo(() => {
    const totals = {};
    for (const exp of trip.expenses || []) {
      totals[exp.category] = (totals[exp.category] || 0) + Number(exp.amount || 0);
    }
    return Object.entries(totals);
  }, [trip.expenses]);

  async function handleSubmit(e) {
    e.preventDefault();
    onError("");
    try {
      await onAddExpense(trip.id, {
        ...form,
        amount: Number(form.amount) || 0,
      });
      setForm((prev) => ({ ...prev, description: "", amount: "" }));
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="two-col">
      <div className="stack">
        <div className="card">
          <div className="section-header">
            <div>
              <h3 className="section-title">Expense Ledger</h3>
              <span className="kpi-meta">
                Total Spent: <strong>{formatCurrency(trip.total_spent, trip.currency, 2)}</strong>{" "}
                · Remaining:{" "}
                <strong>
                  {formatCurrency(Math.max(0, trip.budget - trip.total_spent), trip.currency, 2)}
                </strong>
              </span>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <select
                className="select"
                style={{ width: "auto", padding: "5px 10px", fontSize: "0.84rem" }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                <option value="transport">Transport</option>
                <option value="lodging">Lodging</option>
                <option value="dining">Dining</option>
                <option value="activities">Activities</option>
                <option value="other">Other</option>
              </select>
              <a
                className="btn btn-secondary btn-sm"
                href={api.exportTripUrl(trip.id, "csv")}
                download={`trip-${trip.id}-expenses.csv`}
                style={{ textDecoration: "none" }}
              >
                <Download size={14} /> CSV
              </a>
            </div>
          </div>

          {categorySummary.length > 0 && (
            <div className="pill-tabs" style={{ marginBottom: 14 }}>
              {categorySummary.map(([cat, total]) => (
                <span key={cat} className="badge badge-planning">
                  {EXPENSE_CATEGORY_LABELS[cat] || cat}:{" "}
                  {formatCurrency(total, trip.currency, 0)}
                </span>
              ))}
            </div>
          )}

          {filteredExpenses.length === 0 ? (
            <div className="empty-state">No expenses match this filter.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Paid By</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id}>
                      <td>{exp.expense_date}</td>
                      <td>{exp.description}</td>
                      <td>
                        <span className="badge badge-booked">{exp.category}</span>
                      </td>
                      <td>{exp.paid_by}</td>
                      <td>
                        <strong>{formatCurrency(exp.amount, trip.currency, 2)}</strong>
                      </td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => onDeleteExpense(exp.id).catch((err) => onError(err.message))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h3 className="section-title">Log Expense</h3>
        </div>
        <form className="stack" onSubmit={handleSubmit}>
          <div className="field">
            <label>Description</label>
            <input
              className="input"
              required
              placeholder="e.g. Regional transit passes"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="transport">Transport</option>
                <option value="lodging">Lodging</option>
                <option value="dining">Dining</option>
                <option value="activities">Activities</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label>Amount ({trip.currency})</label>
              <input
                className="input"
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="85.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
          </div>
          <div className="form-grid">
            <div className="field">
              <label>Date</label>
              <input
                className="input"
                type="date"
                required
                value={form.expense_date}
                onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Paid By (Demo)</label>
              <input
                className="input"
                value={form.paid_by}
                onChange={(e) => setForm({ ...form, paid_by: e.target.value })}
              />
            </div>
          </div>
          <button className="btn btn-primary" type="submit">
            <Plus size={16} /> Record Expense
          </button>
        </form>
      </div>
    </div>
  );
}
