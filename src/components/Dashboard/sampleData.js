// Sample data shown when the dashboard backend routes are not available yet.
// The shape matches what the API should return (snake_case, like RenoCalc):
//   projects:     [{ id, name, status }]
//   transactions: [{ id, project_id, date, type, category, amount }]
// `type` is "revenue" or "expense". Dates are YYYY-MM-DD.
// `status` comes from the Proposal Generator:
//   "in_progress" | "client_agreed" | "completed" | "not_interested"
// Only "client_agreed" and "completed" jobs count toward the dashboard numbers.

export const sampleProjects = [
  { id: 1, name: "Kitchen Renovation",  status: "completed" },
  { id: 2, name: "Bathroom Renovation", status: "completed" },
  { id: 3, name: "Flooring",            status: "completed" },
  { id: 4, name: "Roof Repair",         status: "completed" },
  { id: 5, name: "Deck Build",          status: "completed" },
  { id: 6, name: "Interior Painting",   status: "client_agreed" },
  // Proposals that are not signed yet: listed, but never counted.
  { id: 7, name: "Basement Finishing",  status: "in_progress" },
  { id: 8, name: "Garage Epoxy Floor",  status: "not_interested" },
];

const rows = [
  // [project_id, date, type, category, amount]
  // Kitchen Renovation
  [1, "2026-01-15", "revenue", "Deposit", 10000],
  [1, "2026-01-18", "expense", "Materials", 6500],
  [1, "2026-02-05", "expense", "Labor", 5000],
  [1, "2026-02-20", "revenue", "Progress Payment", 8000],
  [1, "2026-02-25", "expense", "Subcontractor", 2500],
  [1, "2026-03-02", "expense", "Permits", 1000],
  [1, "2026-03-10", "revenue", "Final Payment", 7000],
  // Bathroom Renovation
  [2, "2026-02-10", "revenue", "Deposit", 7000],
  [2, "2026-02-14", "expense", "Materials", 4500],
  [2, "2026-03-05", "expense", "Labor", 4000],
  [2, "2026-03-22", "revenue", "Progress Payment", 6000],
  [2, "2026-03-28", "expense", "Subcontractor", 2000],
  [2, "2026-04-02", "expense", "Equipment", 500],
  [2, "2026-04-12", "revenue", "Final Payment", 5000],
  // Flooring
  [3, "2026-04-05", "revenue", "Deposit", 5000],
  [3, "2026-04-08", "expense", "Materials", 4200],
  [3, "2026-04-25", "expense", "Labor", 2800],
  [3, "2026-05-03", "revenue", "Final Payment", 7000],
  // Roof Repair
  [4, "2026-05-12", "revenue", "Deposit", 12000],
  [4, "2026-05-15", "expense", "Materials", 9000],
  [4, "2026-06-02", "expense", "Labor", 7000],
  [4, "2026-06-18", "revenue", "Progress Payment", 10000],
  [4, "2026-06-25", "expense", "Subcontractor", 3000],
  [4, "2026-07-01", "expense", "Equipment", 1000],
  [4, "2026-07-08", "revenue", "Final Payment", 8000],
  // Deck Build
  [5, "2026-06-22", "revenue", "Deposit", 9000],
  [5, "2026-06-26", "expense", "Materials", 6500],
  [5, "2026-07-14", "expense", "Labor", 5000],
  [5, "2026-07-26", "revenue", "Progress Payment", 7000],
  [5, "2026-08-04", "expense", "Materials", 2000],
  [5, "2026-08-10", "expense", "Permits", 500],
  [5, "2026-08-16", "revenue", "Final Payment", 6000],
  // Interior Painting
  [6, "2026-08-20", "revenue", "Deposit", 8000],
  [6, "2026-08-24", "expense", "Materials", 3500],
  [6, "2026-09-03", "expense", "Labor", 6000],
  [6, "2026-09-12", "revenue", "Final Payment", 10000],
  [6, "2026-09-15", "expense", "Equipment", 1500],
];

export const sampleTransactions = rows.map(([project_id, date, type, category, amount], i) => ({
  id: i + 1,
  project_id,
  date,
  type,
  category,
  amount,
}));
