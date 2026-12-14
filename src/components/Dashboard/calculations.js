import { COUNTED_STATUSES, STATUS_LABELS } from "../shared/status";

// Pure functions that turn raw transactions into the numbers the dashboard shows.
// Nothing in here touches React, so each one is easy to test on its own.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Cleans up rows from the API: PostgreSQL returns NUMERIC as a string and
// DATE as a full timestamp, so convert both to something easy to work with.
export function normalizeTransactions(rows) {
  return rows.map(t => ({
    ...t,
    project_id: Number(t.project_id),
    amount:     parseFloat(t.amount) || 0,
    date:       String(t.date).slice(0, 10), // YYYY-MM-DD
  }));
}

export function toIsoDate(d) {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Turns the selected date option into { from, to }. null means "no limit".
export function getDateRange(dateFilter, customFrom, customTo, today = new Date()) {
  const daysAgo = n => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return toIsoDate(d);
  };
  switch (dateFilter) {
    case "last30":   return { from: daysAgo(30), to: toIsoDate(today) };
    case "last90":   return { from: daysAgo(90), to: toIsoDate(today) };
    case "thisYear": return { from: `${today.getFullYear()}-01-01`, to: toIsoDate(today) };
    case "custom":   return { from: customFrom || null, to: customTo || null };
    default:         return { from: null, to: null };
  }
}

export function filterTransactions(transactions, projectId, range) {
  return transactions.filter(t => {
    if (projectId !== "all" && t.project_id !== Number(projectId)) return false;
    // YYYY-MM-DD strings sort in date order, so plain comparison works.
    if (range.from && t.date < range.from) return false;
    if (range.to && t.date > range.to) return false;
    return true;
  });
}

export function getTotals(transactions) {
  let revenue = 0;
  let expenses = 0;
  for (const t of transactions) {
    if (t.type === "revenue") revenue += t.amount;
    else expenses += t.amount;
  }
  const profit = revenue - expenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : null;
  return { revenue, expenses, profit, margin };
}

// One row per project that has activity in the filtered transactions.
export function getProjectPerformance(transactions, projects) {
  return projects
    .map(p => {
      const own = transactions.filter(t => t.project_id === Number(p.id));
      return {
        id: p.id,
        name: p.name,
        status: p.status,
        count: own.length,
        categories: getCategoryBreakdown(own),
        ...getTotals(own),
      };
    })
    .filter(row => row.count > 0);
}

// Revenue and expenses per calendar month, in order, with empty months filled in.
export function getMonthlyTotals(transactions) {
  if (transactions.length === 0) return [];

  const byMonth = {};
  for (const t of transactions) {
    const key = t.date.slice(0, 7); // YYYY-MM
    if (!byMonth[key]) byMonth[key] = { revenue: 0, expenses: 0 };
    if (t.type === "revenue") byMonth[key].revenue += t.amount;
    else byMonth[key].expenses += t.amount;
  }

  const keys = Object.keys(byMonth).sort();
  let [year, month] = keys[0].split("-").map(Number);
  const [lastYear, lastMonth] = keys[keys.length - 1].split("-").map(Number);
  const showYear = year !== lastYear;

  const result = [];
  while (year < lastYear || (year === lastYear && month <= lastMonth)) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const totals = byMonth[key] || { revenue: 0, expenses: 0 };
    const label = showYear ? `${MONTHS[month - 1]} '${String(year).slice(2)}` : MONTHS[month - 1];
    result.push({ key, label, ...totals });
    month += 1;
    if (month > 12) { month = 1; year += 1; }
  }
  return result;
}

// ── Proposal status ───────────────────────────────────────────────────────────
// Only signed or completed proposals feed the dashboard's financial numbers.
// (The status names live in shared/status.js so every tab uses the same ones.)
export { COUNTED_STATUSES, STATUS_LABELS };

// Projects without a status (older backend data) are counted, so the
// dashboard never goes blank just because the column is missing.
export function isCounted(project) {
  return !project.status || COUNTED_STATUSES.includes(project.status);
}

// ── Expense categories ────────────────────────────────────────────────────────
// Expenses grouped by category (Labor, Materials, ...), largest first.
export function getCategoryBreakdown(transactions) {
  const byCategory = {};
  let total = 0;
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const name = t.category || "Uncategorized";
    byCategory[name] = (byCategory[name] || 0) + t.amount;
    total += t.amount;
  }
  return Object.entries(byCategory)
    .map(([category, amount]) => ({ category, amount, share: total > 0 ? (amount / total) * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

// For one category: how much each project spent on it, largest first.
export function getCategoryProjects(transactions, projects, category) {
  const byProject = {};
  for (const t of transactions) {
    if (t.type !== "expense" || (t.category || "Uncategorized") !== category) continue;
    byProject[t.project_id] = (byProject[t.project_id] || 0) + t.amount;
  }
  return Object.entries(byProject)
    .map(([id, amount]) => ({
      id: Number(id),
      name: projects.find(p => Number(p.id) === Number(id))?.name || `Project ${id}`,
      amount,
    }))
    .sort((a, b) => b.amount - a.amount);
}

// Years that have any activity, newest first (for the export picker).
export function getYears(transactions) {
  return [...new Set(transactions.map(t => t.date.slice(0, 4)))].sort().reverse();
}
