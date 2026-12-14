// Data layer for proposals (saved quotes). Used by RenoCalc, the Proposal
// Generator and the Dashboard, so all three tabs share one set of proposals.
//
// When the RenoCalc backend is running, proposals live in the database
// (the `quotes` table). When it isn't, they're kept in this browser's storage
// so the app can still be demoed; a notice on screen says which one is in use.

import { fetchQuotes, fetchQuote, saveQuote, updateQuote, updateQuoteStatus, deleteQuote } from "../../api";
import { COUNTED_STATUSES } from "../shared/status";

const STORAGE_KEY = "arise_proposals_v1";

// ── Where are proposals stored? ───────────────────────────────────────────────
let modePromise = null;

// Resolves to "api" (database) or "local" (this browser). Checked once per page load.
export function getStorageMode() {
  if (!modePromise) {
    modePromise = fetchQuotes().then(() => "api", () => "local");
  }
  return modePromise;
}

function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function writeLocal(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage can be unavailable (private browsing); nothing else to do.
  }
}

// ── Totals ────────────────────────────────────────────────────────────────────
// Works for any object with `items` and `markup_pct`.
// items: [{ service_id, name, category, unit, labor_cost, material_cost, quantity }]
export function proposalTotals(proposal) {
  const markup = Number(proposal.markup_pct) || 0;
  let labor = 0;
  let material = 0;
  const byCategory = {};

  for (const item of proposal.items || []) {
    const qty = Number(item.quantity) || 0;
    const l = (Number(item.labor_cost) || 0) * qty;
    const m = (Number(item.material_cost) || 0) * qty;
    labor += l;
    material += m;
    const name = item.category || "Other";
    if (!byCategory[name]) byCategory[name] = { category: name, labor: 0, material: 0, total: 0 };
    byCategory[name].labor += l;
    byCategory[name].material += m;
    byCategory[name].total += l + m;
  }

  const base = labor + material;
  const markupAmt = base * (markup / 100);
  const total = base + markupAmt;
  return {
    labor,
    material,
    base,
    markupAmt,
    total,
    margin: total > 0 ? (markupAmt / total) * 100 : 0,
    byCategory: Object.values(byCategory).sort((a, b) => b.total - a.total),
  };
}

// ── Converting between the API's shape and the app's shape ───────────────────
function fromApi(q) {
  return {
    ...q,
    markup_pct: Number(q.markup_pct),
    subtotal: Number(q.subtotal) || 0,
    total: Number(q.total) || 0,
    change_orders: Number(q.change_orders) || 0,
    status: q.status || "in_progress",
    items: (q.line_items || []).map(li => ({
      service_id: li.service_id,
      name: li.service_name,
      category: li.category,
      unit: li.unit,
      labor_cost: Number(li.labor_cost_snapshot),
      material_cost: Number(li.material_cost_snapshot),
      quantity: Number(li.quantity),
    })),
  };
}

function toApi(p) {
  return {
    client_name: p.client_name,
    client_address: p.client_address,
    client_email: p.client_email,
    client_phone: p.client_phone,
    project_title: p.project_title,
    description: p.description,
    quote_date: p.quote_date,
    markup_pct: Number(p.markup_pct) || 0,
    status: p.status,
    change_orders: p.change_orders,
    items: p.items.map(i => ({
      service_id: i.service_id,
      quantity: Number(i.quantity),
      labor_cost: Number(i.labor_cost),
      material_cost: Number(i.material_cost),
    })),
  };
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function emptyProposal() {
  return {
    client_name: "", client_address: "", client_email: "", client_phone: "",
    project_title: "", description: "", quote_date: todayIso(),
    markup_pct: 30, status: "in_progress", change_orders: 0, items: [],
  };
}

// ── CRUD ──────────────────────────────────────────────────────────────────────
export async function listProposals() {
  if ((await getStorageMode()) === "api") return (await fetchQuotes()).map(fromApi);
  return readLocal().sort((a, b) => b.id - a.id);
}

export async function getProposal(id) {
  if ((await getStorageMode()) === "api") return fromApi(await fetchQuote(id));
  const found = readLocal().find(p => p.id === Number(id));
  if (!found) throw new Error("Proposal not found");
  return found;
}

// Creates a proposal (status "in progress") and returns its id.
export async function createProposal(data) {
  const proposal = { ...emptyProposal(), ...data, status: "in_progress", change_orders: 0 };
  if ((await getStorageMode()) === "api") {
    const result = await saveQuote(toApi(proposal));
    return result.id;
  }
  const list = readLocal();
  const id = list.reduce((max, p) => Math.max(max, p.id), 1000) + 1;
  const totals = proposalTotals(proposal);
  const now = new Date().toISOString();
  list.push({ ...proposal, id, subtotal: totals.base, total: totals.total, created_at: now, updated_at: now });
  writeLocal(list);
  return id;
}

export async function updateProposal(id, data) {
  if ((await getStorageMode()) === "api") {
    await updateQuote(id, toApi(data));
    return;
  }
  const list = readLocal();
  const index = list.findIndex(p => p.id === Number(id));
  if (index === -1) throw new Error("Proposal not found");
  const totals = proposalTotals(data);
  list[index] = { ...list[index], ...data, id: Number(id), subtotal: totals.base, total: totals.total, updated_at: new Date().toISOString() };
  writeLocal(list);
}

export async function setProposalStatus(id, status) {
  if ((await getStorageMode()) === "api") {
    await updateQuoteStatus(id, status);
    return;
  }
  const list = readLocal();
  const proposal = list.find(p => p.id === Number(id));
  if (!proposal) throw new Error("Proposal not found");
  proposal.status = status;
  proposal.updated_at = new Date().toISOString();
  writeLocal(list);
}

export async function removeProposal(id) {
  if ((await getStorageMode()) === "api") {
    await deleteQuote(id);
    return;
  }
  writeLocal(readLocal().filter(p => p.id !== Number(id)));
}

// ── Dashboard data from browser-stored proposals ─────────────────────────────
// Mirrors GET /api/dashboard/projects and /transactions on the backend, so the
// Dashboard reflects proposals even when the backend isn't running.
export function localDashboardData() {
  const proposals = readLocal();
  const projects = proposals.map(p => ({
    id: p.id,
    name: p.project_title && p.client_name ? `${p.project_title} – ${p.client_name}` : (p.project_title || p.client_name || `Proposal #${p.id}`),
    status: p.status,
  }));

  const transactions = [];
  for (const p of proposals) {
    if (!COUNTED_STATUSES.includes(p.status)) continue;
    const totals = proposalTotals(p);
    transactions.push({ id: `rev-${p.id}`, project_id: p.id, date: p.quote_date, type: "revenue", category: "Contract", amount: totals.total });
    if (totals.labor > 0) {
      transactions.push({ id: `lab-${p.id}`, project_id: p.id, date: p.quote_date, type: "expense", category: "Labor", amount: totals.labor });
    }
    for (const c of totals.byCategory) {
      if (c.material > 0) {
        transactions.push({ id: `mat-${p.id}-${c.category}`, project_id: p.id, date: p.quote_date, type: "expense", category: `${c.category} materials`, amount: c.material });
      }
    }
  }
  return { projects, transactions };
}
