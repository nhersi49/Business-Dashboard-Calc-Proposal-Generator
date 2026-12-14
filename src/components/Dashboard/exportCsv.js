// Builds a CSV of one year's counted work (signed + completed jobs) for
// bookkeeping, then downloads it. Opens directly in Excel or Google Sheets.

import { STATUS_LABELS } from "./calculations";

function csvCell(value) {
  const text = String(value ?? "");
  // Wrap in quotes if the value contains a comma, quote, or line break.
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function downloadYearCsv(year, transactions, projects) {
  const rows = transactions
    .filter(t => t.date.startsWith(year))
    .sort((a, b) => a.date.localeCompare(b.date));

  const header = ["Date", "Project", "Status", "Type", "Category", "Amount"];
  const lines = [header.join(",")];

  let revenue = 0;
  let expenses = 0;
  for (const t of rows) {
    const project = projects.find(p => Number(p.id) === t.project_id);
    if (t.type === "revenue") revenue += t.amount;
    else expenses += t.amount;
    lines.push([
      t.date,
      project?.name || `Project ${t.project_id}`,
      STATUS_LABELS[project?.status] || "",
      t.type === "revenue" ? "Revenue" : "Expense",
      t.category,
      t.amount.toFixed(2),
    ].map(csvCell).join(","));
  }

  // Year totals at the bottom, separated by a blank line.
  lines.push("");
  lines.push(`Total revenue,,,,,${revenue.toFixed(2)}`);
  lines.push(`Total expenses,,,,,${expenses.toFixed(2)}`);
  lines.push(`Profit,,,,,${(revenue - expenses).toFixed(2)}`);

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `arise-financials-${year}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return rows.length;
}
