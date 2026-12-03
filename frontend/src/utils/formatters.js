/**
 * Formatting helpers for currency, dates, and trip metrics.
 */

export function formatCurrency(amount, currency = "USD", decimals = 0) {
  const safeCode = currency && currency.length === 3 ? currency.toUpperCase() : "USD";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: safeCode,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(Number(amount || 0));
  } catch {
    return `${safeCode} ${Number(amount || 0).toFixed(decimals)}`;
  }
}

export function calculateTripDays(startDate, endDate) {
  if (!startDate || !endDate) return 1;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

export function addDaysToIso(isoDate, daysToAdd) {
  const base = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setDate(base.getDate() + daysToAdd);
  return base.toISOString().slice(0, 10);
}

export function formatStatusLabel(status) {
  return String(status || "").replace(/_/g, " ");
}

export const EXPENSE_CATEGORY_LABELS = {
  transport: "Transport",
  lodging: "Lodging",
  dining: "Dining",
  activities: "Activities",
  other: "Other",
};

export const CHECKLIST_CATEGORY_LABELS = {
  prep: "Preparation",
  clothing: "Clothing",
  gear: "Gear & Tech",
  general: "General",
};

export const NOTE_TAG_LABELS = {
  general: "General",
  logistics: "Logistics",
  dining: "Dining",
  safety: "Safety",
  budget: "Budget",
};
