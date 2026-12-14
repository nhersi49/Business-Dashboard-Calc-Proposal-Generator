const express = require("express");
const router = express.Router();
const db = require("../db/connection");

// The Business Dashboard reads its numbers from saved quotes/proposals.
// Every proposal is listed as a project, but only signed ("client_agreed")
// or "completed" ones produce revenue and expenses.
const COUNTED = ["client_agreed", "completed"];

// ── GET /api/dashboard/projects ───────────────────────────────────────────────
// Returns: [{ id, name, status }]
router.get("/projects", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        id,
        CASE
          WHEN project_title IS NOT NULL AND project_title <> '' AND client_name IS NOT NULL AND client_name <> ''
            THEN CONCAT(project_title, ' – ', client_name)
          ELSE COALESCE(NULLIF(project_title, ''), NULLIF(client_name, ''), CONCAT('Proposal #', id))
        END AS name,
        status
      FROM quotes
      ORDER BY COALESCE(quote_date, created_at), id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/dashboard/transactions ───────────────────────────────────────────
// Returns: [{ id, project_id, date, type, category, amount }]
// For each signed/completed proposal:
//   - one revenue row: the client total (what the client pays)
//   - one "Labor" expense row: all labor on the job
//   - one expense row per service category for materials, e.g. "Tile Installation materials"
router.get("/transactions", async (req, res) => {
  try {
    const [quotes] = await db.query(`
      SELECT id, total, DATE_FORMAT(COALESCE(quote_date, created_at), '%Y-%m-%d') AS date
      FROM quotes
      WHERE status IN (?)
    `, [COUNTED]);

    const [costs] = await db.query(`
      SELECT
        q.id   AS project_id,
        c.name AS category,
        SUM(li.labor_cost_snapshot    * li.quantity) AS labor,
        SUM(li.material_cost_snapshot * li.quantity) AS material
      FROM quotes q
      JOIN quote_line_items li ON li.quote_id = q.id
      JOIN services s          ON li.service_id = s.id
      JOIN categories c        ON s.category_id = c.id
      WHERE q.status IN (?)
      GROUP BY q.id, c.name
    `, [COUNTED]);

    const dateOf = Object.fromEntries(quotes.map(q => [q.id, q.date]));
    const rows = [];

    for (const q of quotes) {
      rows.push({ id: `rev-${q.id}`, project_id: q.id, date: q.date, type: "revenue", category: "Contract", amount: Number(q.total) || 0 });
    }

    const laborByProject = {};
    for (const c of costs) {
      laborByProject[c.project_id] = (laborByProject[c.project_id] || 0) + Number(c.labor);
      if (Number(c.material) > 0) {
        rows.push({
          id: `mat-${c.project_id}-${c.category}`,
          project_id: c.project_id,
          date: dateOf[c.project_id],
          type: "expense",
          category: `${c.category} materials`,
          amount: Number(Number(c.material).toFixed(2)),
        });
      }
    }
    for (const [projectId, labor] of Object.entries(laborByProject)) {
      if (labor > 0) {
        rows.push({
          id: `lab-${projectId}`,
          project_id: Number(projectId),
          date: dateOf[projectId],
          type: "expense",
          category: "Labor",
          amount: Number(labor.toFixed(2)),
        });
      }
    }

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
