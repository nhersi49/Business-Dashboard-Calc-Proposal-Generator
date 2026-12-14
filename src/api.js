// All API calls to the RenoCalc backend live here.
// If the backend URL ever changes, you only need to update this one file.

const BASE_URL = "http://localhost:3001/api";

// ── Services ──────────────────────────────────────────────────────────────────

export async function fetchServices() {
  const res = await fetch(`${BASE_URL}/services`);
  if (!res.ok) throw new Error("Failed to load services");
  return res.json();
}

export async function fetchCategories() {
  const res = await fetch(`${BASE_URL}/services/categories/all`);
  if (!res.ok) throw new Error("Failed to load categories");
  return res.json();
}

export async function createService(data) {
  const res = await fetch(`${BASE_URL}/services`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create service");
  return res.json();
}

export async function updateService(id, data) {
  const res = await fetch(`${BASE_URL}/services/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update service");
  return res.json();
}

export async function deleteService(id) {
  const res = await fetch(`${BASE_URL}/services/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete service");
  return res.json();
}

// ── Quotes ────────────────────────────────────────────────────────────────────

export async function fetchQuotes() {
  const res = await fetch(`${BASE_URL}/quotes`);
  if (!res.ok) throw new Error("Failed to load quotes");
  return res.json();
}

export async function fetchQuote(id) {
  const res = await fetch(`${BASE_URL}/quotes/${id}`);
  if (!res.ok) throw new Error("Failed to load quote");
  return res.json();
}

export async function saveQuote(data) {
  // data: { client_name, markup_pct, items: [{ service_id, quantity }] }
  const res = await fetch(`${BASE_URL}/quotes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save quote");
  return res.json();
}

export async function deleteQuote(id) {
  const res = await fetch(`${BASE_URL}/quotes/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete quote");
  return res.json();
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
// The backend needs these two routes for the Dashboard tab:
//   GET /api/dashboard/projects      -> [{ id, name }]
//   GET /api/dashboard/transactions  -> [{ id, project_id, date, type, category, amount }]
// `type` is "revenue" or "expense". Until they exist, the Dashboard shows sample data.

export async function fetchDashboardProjects() {
  const res = await fetch(`${BASE_URL}/dashboard/projects`);
  if (!res.ok) throw new Error("Failed to load projects");
  return res.json();
}

export async function fetchDashboardTransactions() {
  const res = await fetch(`${BASE_URL}/dashboard/transactions`);
  if (!res.ok) throw new Error("Failed to load transactions");
  return res.json();
}

// ── Proposals (saved quotes) ──────────────────────────────────────────────────
// Each saved quote is a proposal in the Proposal Generator.

export async function updateQuote(id, data) {
  // data: { client_name, client_address, ..., markup_pct, status, change_orders,
  //         items: [{ service_id, quantity, labor_cost, material_cost }] }
  const res = await fetch(`${BASE_URL}/quotes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Failed to update quote");
  return res.json();
}

export async function updateQuoteStatus(id, status) {
  const res = await fetch(`${BASE_URL}/quotes/${id}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update status");
  return res.json();
}
