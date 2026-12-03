import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import { api } from "../api";
import { formatCurrency } from "../utils/formatters";

export default function AnalyticsView({ analytics, onOpenTrip }) {
  const [amount, setAmount] = useState("1000");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [conversion, setConversion] = useState(null);
  const [convError, setConvError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const numeric = Number(amount);
    if (Number.isNaN(numeric) || numeric < 0) return;

    api
      .convertCurrency({
        amount: numeric,
        fromCurrency,
        toCurrency,
      })
      .then((res) => {
        if (!cancelled) {
          setConversion(res);
          setConvError("");
        }
      })
      .catch((err) => {
        if (!cancelled) setConvError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [amount, fromCurrency, toCurrency]);

  if (!analytics) return null;

  const maxMonthly = Math.max(
    1,
    ...(analytics.monthly_spend || []).map((m) => m.total)
  );

  const currencies = conversion?.available_currencies || [
    "USD",
    "EUR",
    "GBP",
    "JPY",
    "CHF",
    "CAD",
    "AUD",
  ];

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Avg Trip Duration</span>
            <Clock size={18} />
          </div>
          <div className="kpi-value">{analytics.average_trip_days} days</div>
          <div className="kpi-meta">Across {analytics.total_trips} total trips</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Avg Daily Spend</span>
            <DollarSign size={18} />
          </div>
          <div className="kpi-value">{formatCurrency(analytics.average_daily_spend, "USD", 2)}</div>
          <div className="kpi-meta">Combined expenses / active travel days</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Booking Confirmation</span>
            <CheckCircle2 size={18} />
          </div>
          <div className="kpi-value">{analytics.booking_confirmation_rate}%</div>
          <div className="kpi-meta">Non-cancelled reservations confirmed</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-header">
            <span>Net Budget Variance</span>
            <TrendingUp size={18} />
          </div>
          <div className="kpi-value">{formatCurrency(analytics.budget_variance)}</div>
          <div className="kpi-meta">
            {analytics.budget_variance >= 0 ? "Remaining under budget" : "Over planned budget"}
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Destination Spend vs Budget</h2>
            <BarChart3 size={18} />
          </div>
          {analytics.destination_breakdown.length === 0 ? (
            <div className="empty-state">No destination data yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Destination</th>
                    <th>Trips</th>
                    <th>Budget</th>
                    <th>Spent</th>
                    <th>Utilization</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.destination_breakdown.map((row) => {
                    const pct =
                      row.budget > 0 ? Math.round((row.spent / row.budget) * 100) : 0;
                    return (
                      <tr key={row.destination}>
                        <td>
                          <strong>{row.destination}</strong>
                        </td>
                        <td>{row.trips}</td>
                        <td>{formatCurrency(row.budget)}</td>
                        <td>{formatCurrency(row.spent)}</td>
                        <td>
                          <span className={`badge ${pct > 100 ? "badge-cancelled" : "badge-completed"}`}>
                            {pct}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Demo Currency Estimator</h2>
            <ArrowRightLeft size={18} />
          </div>
          <p className="kpi-meta" style={{ marginTop: 0 }}>
            Uses static local demo reference rates — no external API keys required.
          </p>

          {convError && <div className="error-box">{convError}</div>}

          <div className="stack">
            <div className="field">
              <label>Amount</label>
              <input
                className="input"
                type="number"
                min="0"
                step="10"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label>From</label>
                <select
                  className="select"
                  value={fromCurrency}
                  onChange={(e) => setFromCurrency(e.target.value)}
                >
                  {currencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>To</label>
                <select
                  className="select"
                  value={toCurrency}
                  onChange={(e) => setToCurrency(e.target.value)}
                >
                  {currencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {conversion && (
              <div className="list-row" style={{ alignItems: "center" }}>
                <div>
                  <div className="kpi-meta">Estimated Demo Value</div>
                  <div style={{ fontSize: "1.45rem", fontWeight: 700 }}>
                    {formatCurrency(conversion.converted_amount, conversion.to_currency, 2)}
                  </div>
                </div>
                <span className="badge badge-in_progress">
                  1 {conversion.from_currency} = {conversion.rate} {conversion.to_currency}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Monthly Expense Timeline</h2>
          </div>
          {analytics.monthly_spend.length === 0 ? (
            <div className="empty-state">No dated expenses recorded yet.</div>
          ) : (
            <div className="stack">
              {analytics.monthly_spend.map((m) => {
                const pct = Math.round((m.total / maxMonthly) * 100);
                return (
                  <div key={m.month}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.86rem",
                        marginBottom: 4,
                      }}
                    >
                      <span>{m.month}</span>
                      <strong>{formatCurrency(m.total)}</strong>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Policy Compliance Audit</h2>
          </div>
          {analytics.policy_compliance.length === 0 ? (
            <div className="empty-state">No trips assigned to travel policies yet.</div>
          ) : (
            <div className="stack">
              {analytics.policy_compliance.map((item) => (
                <div key={item.trip_id} className="list-row">
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      {item.compliant ? (
                        <CheckCircle2 size={16} color="var(--success)" />
                      ) : (
                        <AlertTriangle size={16} color="var(--accent)" />
                      )}
                      <strong>{item.trip_title}</strong>
                      <span
                        className={`badge ${
                          item.compliant ? "badge-completed" : "badge-pending"
                        }`}
                      >
                        {item.compliant ? "Compliant" : "Needs Review"}
                      </span>
                    </div>
                    <div className="kpi-meta" style={{ marginTop: 4 }}>
                      Policy: {item.policy_name}
                      {item.warnings.length > 0 ? ` — ${item.warnings.join(" ")}` : ""}
                    </div>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenTrip(item.trip_id)}
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
