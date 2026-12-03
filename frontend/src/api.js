const API_BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request("/health"),
  resetDemo: () => request("/demo/reset", { method: "POST" }),
  getDashboard: () => request("/dashboard"),
  getAnalytics: () => request("/analytics"),

  convertCurrency: ({ amount, fromCurrency, toCurrency }) => {
    const params = new URLSearchParams({
      amount: String(amount),
      from_currency: fromCurrency,
      to_currency: toCurrency,
    });
    return request(`/currencies/convert?${params.toString()}`);
  },

  listTrips: ({ status = "all", search = "" } = {}) => {
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    return request(`/trips${qs ? `?${qs}` : ""}`);
  },
  getTrip: (tripId) => request(`/trips/${tripId}`),
  createTrip: (payload) =>
    request("/trips", { method: "POST", body: JSON.stringify(payload) }),
  updateTrip: (tripId, payload) =>
    request(`/trips/${tripId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  cloneTrip: (tripId, payload) =>
    request(`/trips/${tripId}/clone`, { method: "POST", body: JSON.stringify(payload) }),
  deleteTrip: (tripId) =>
    request(`/trips/${tripId}`, { method: "DELETE" }),
  exportTripUrl: (tripId, format = "markdown") =>
    `${API_BASE}/trips/${tripId}/export?format=${encodeURIComponent(format)}`,

  addItineraryItem: (tripId, payload) =>
    request(`/trips/${tripId}/itinerary`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateItineraryItem: (itemId, payload) =>
    request(`/itinerary/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteItineraryItem: (itemId) =>
    request(`/itinerary/${itemId}`, { method: "DELETE" }),

  addBooking: (tripId, payload) =>
    request(`/trips/${tripId}/bookings`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateBooking: (bookingId, payload) =>
    request(`/bookings/${bookingId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteBooking: (bookingId) =>
    request(`/bookings/${bookingId}`, { method: "DELETE" }),

  addExpense: (tripId, payload) =>
    request(`/trips/${tripId}/expenses`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteExpense: (expenseId) =>
    request(`/expenses/${expenseId}`, { method: "DELETE" }),

  addChecklistItem: (tripId, payload) =>
    request(`/trips/${tripId}/checklist`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  toggleChecklistItem: (itemId, isCompleted) =>
    request(`/checklist/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify({ is_completed: isCompleted }),
    }),
  deleteChecklistItem: (itemId) =>
    request(`/checklist/${itemId}`, { method: "DELETE" }),

  addTripNote: (tripId, payload) =>
    request(`/trips/${tripId}/notes`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteTripNote: (noteId) =>
    request(`/notes/${noteId}`, { method: "DELETE" }),

  listPolicies: () => request("/policies"),
  createPolicy: (payload) =>
    request("/policies", { method: "POST", body: JSON.stringify(payload) }),
  updatePolicy: (policyId, payload) =>
    request(`/policies/${policyId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deletePolicy: (policyId) =>
    request(`/policies/${policyId}`, { method: "DELETE" }),

  listGuides: () => request("/guides"),
  createGuide: (payload) =>
    request("/guides", { method: "POST", body: JSON.stringify(payload) }),
  deleteGuide: (guideId) =>
    request(`/guides/${guideId}`, { method: "DELETE" }),

  listTravelers: () => request("/travelers"),
  createTraveler: (payload) =>
    request("/travelers", { method: "POST", body: JSON.stringify(payload) }),
  deleteTraveler: (travelerId) =>
    request(`/travelers/${travelerId}`, { method: "DELETE" }),
};
