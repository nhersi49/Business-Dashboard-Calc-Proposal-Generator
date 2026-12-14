const express = require("express");
const router = express.Router();
const db = require("../db/connection");

// Each saved quote is also a proposal in the Proposal Generator.
// Status flow: in_progress -> client_agreed -> completed   (or not_interested)
// Only client_agreed and completed quotes feed the dashboard.
const STATUSES = ["in_progress", "client_agreed", "completed", "not_interested"];

// Columns returned to the front-end. quote_date is formatted as YYYY-MM-DD so
// it doesn't shift by a day when converted between time zones.
const QUOTE_COLUMNS = `
  id, client_name, client_address, client_email, client_phone,
  project_title, description,
  DATE_FORMAT(COALESCE(quote_date, created_at), '%Y-%m-%d') AS quote_date,
  markup_pct, subtotal, total, profit_margin_pct,
  status, change_orders, created_at, updated_at
`;

// ── Helper: calculate markup and margin ───────────────────────────────────────
// markup_pct: e.g. 30 means 30%
// subtotal: base cost (labor + materials) before markup
// Returns { markupAmount, total, profitMarginPct }
function calculateTotals(subtotal, markup_pct) {
  const markupAmount = subtotal * (markup_pct / 100);
  const total = subtotal + markupAmount;
  const profitMarginPct = total > 0 ? (markupAmount / total) * 100 : 0;
  return {
    markupAmount: parseFloat(markupAmount.toFixed(2)),
    total: parseFloat(total.toFixed(2)),
    profitMarginPct: parseFloat(profitMarginPct.toFixed(2)),
  };
}

// ── Helper: validate the client/proposal fields in a request body ─────────────
// Returns { fields } or { error }. All values go into parameterized queries
// (the ? placeholders), which is what protects against SQL injection.
function readQuoteFields(body) {
  const markup = Number(body.markup_pct ?? 30);
  if (!Number.isFinite(markup) || markup < 0 || markup > 1000) {
    return { error: "markup_pct must be a number between 0 and 1000" };
  }
  const date = body.quote_date || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: "quote_date must be in YYYY-MM-DD format" };
  }
  const text = (value, max) => (value == null ? null : String(value).slice(0, max));
  return {
    fields: {
      client_name:    text(body.client_name, 200),
      client_address: text(body.client_address, 300),
      client_email:   text(body.client_email, 200),
      client_phone:   text(body.client_phone, 50),
      project_title:  text(body.project_title, 200),
      description:    text(body.description, 5000),
      quote_date:     date,
      markup_pct:     markup,
    },
  };
}

// ── Helper: turn requested items into line items with cost snapshots ──────────
// For each item: { service_id, quantity, labor_cost?, material_cost? }
// - New items (no costs sent) use the service's current costs.
// - Items already on a proposal send their saved costs back, so editing a
//   proposal doesn't silently change prices that were already quoted.
async function resolveItems(conn, items, markup_pct) {
  let subtotal = 0;
  const resolved = [];

  for (const item of items) {
    const quantity = Number(item.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error(`Quantity for service ${item.service_id} must be greater than 0`);
    }

    const hasSnapshot = item.labor_cost !== undefined && item.material_cost !== undefined;
    const [svcRows] = await conn.query(
      hasSnapshot
        ? "SELECT id, labor_cost, material_cost FROM services WHERE id = ?"
        : "SELECT id, labor_cost, material_cost FROM services WHERE id = ? AND is_active = 1",
      [item.service_id]
    );
    if (svcRows.length === 0) throw new Error(`Service ID ${item.service_id} not found or inactive`);

    const svc = svcRows[0];
    const labor    = hasSnapshot ? Number(item.labor_cost)    : parseFloat(svc.labor_cost);
    const material = hasSnapshot ? Number(item.material_cost) : parseFloat(svc.material_cost);
    if (![labor, material].every(n => Number.isFinite(n) && n >= 0)) {
      throw new Error(`Costs for service ${item.service_id} must be 0 or more`);
    }

    const costPerUnit = labor + material;
    const lineTotal = parseFloat((costPerUnit * (1 + markup_pct / 100) * quantity).toFixed(2));

    subtotal += costPerUnit * quantity;
    resolved.push({
      service_id: svc.id,
      quantity,
      labor_cost_snapshot: labor,
      material_cost_snapshot: material,
      line_total: lineTotal,
    });
  }

  return { subtotal, resolved };
}

async function insertLineItems(conn, quoteId, items) {
  for (const item of items) {
    await conn.query(`
      INSERT INTO quote_line_items
        (quote_id, service_id, quantity, labor_cost_snapshot, material_cost_snapshot, line_total)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [quoteId, item.service_id, item.quantity, item.labor_cost_snapshot, item.material_cost_snapshot, item.line_total]);
  }
}

// ── GET /api/quotes ───────────────────────────────────────────────────────────
// Returns all quotes/proposals (summary only, no line items)
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT ${QUOTE_COLUMNS} FROM quotes ORDER BY created_at DESC, id DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/quotes/:id ───────────────────────────────────────────────────────
// Returns a single quote with all its line items
router.get("/:id", async (req, res) => {
  try {
    const [quoteRows] = await db.query(`SELECT ${QUOTE_COLUMNS} FROM quotes WHERE id = ?`, [req.params.id]);
    if (quoteRows.length === 0) return res.status(404).json({ error: "Quote not found" });

    const [lineItems] = await db.query(`
      SELECT
        qli.*,
        s.name  AS service_name,
        s.unit,
        c.name  AS category
      FROM quote_line_items qli
      JOIN services s ON qli.service_id = s.id
      JOIN categories c ON s.category_id = c.id
      WHERE qli.quote_id = ?
      ORDER BY qli.id
    `, [req.params.id]);

    res.json({ ...quoteRows[0], line_items: lineItems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/quotes ──────────────────────────────────────────────────────────
// Creates a new quote (status in_progress) and all its line items in one request
// Body: {
//   client_name: "John Smith", client_address: "12 Oak St", project_title: "Kitchen Renovation",
//   quote_date: "2026-10-21", markup_pct: 30,
//   items: [ { service_id: 1, quantity: 200 }, { service_id: 4, quantity: 500 } ]
// }
router.post("/", async (req, res) => {
  const { items } = req.body;
  if (!items || items.length === 0) {
    return res.status(400).json({ error: "At least one line item is required" });
  }
  const { fields, error } = readQuoteFields(req.body);
  if (error) return res.status(400).json({ error });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // New quotes always use the services' current costs
    const freshItems = items.map(({ service_id, quantity }) => ({ service_id, quantity }));
    const { subtotal, resolved } = await resolveItems(conn, freshItems, fields.markup_pct);
    const { total, profitMarginPct } = calculateTotals(subtotal, fields.markup_pct);

    const [quoteResult] = await conn.query(`
      INSERT INTO quotes
        (client_name, client_address, client_email, client_phone, project_title, description,
         quote_date, markup_pct, subtotal, total, profit_margin_pct, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_progress')
    `, [fields.client_name, fields.client_address, fields.client_email, fields.client_phone,
        fields.project_title, fields.description, fields.quote_date, fields.markup_pct,
        subtotal.toFixed(2), total, profitMarginPct]);

    const quoteId = quoteResult.insertId;
    await insertLineItems(conn, quoteId, resolved);

    await conn.commit();
    res.status(201).json({
      id: quoteId,
      subtotal: parseFloat(subtotal.toFixed(2)),
      total,
      profit_margin_pct: profitMarginPct,
      message: "Quote saved",
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// ── PUT /api/quotes/:id ───────────────────────────────────────────────────────
// Edits a proposal: client details, markup, and the full list of line items
// (used by the Proposal Generator's edit mode / change orders).
// Body: same fields as POST, plus optional change_orders and status.
// Items already on the proposal should include their labor_cost and material_cost.
router.put("/:id", async (req, res) => {
  const { items } = req.body;
  if (!items || items.length === 0) {
    return res.status(400).json({ error: "At least one line item is required" });
  }
  const { fields, error } = readQuoteFields(req.body);
  if (error) return res.status(400).json({ error });

  const status = req.body.status;
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(", ")}` });
  }
  const changeOrders = req.body.change_orders === undefined ? null : Math.max(0, parseInt(req.body.change_orders, 10) || 0);

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query("SELECT id FROM quotes WHERE id = ? FOR UPDATE", [req.params.id]);
    if (existing.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: "Quote not found" });
    }

    const { subtotal, resolved } = await resolveItems(conn, items, fields.markup_pct);
    const { total, profitMarginPct } = calculateTotals(subtotal, fields.markup_pct);

    await conn.query(`
      UPDATE quotes SET
        client_name = ?, client_address = ?, client_email = ?, client_phone = ?,
        project_title = ?, description = ?, quote_date = ?, markup_pct = ?,
        subtotal = ?, total = ?, profit_margin_pct = ?,
        status        = COALESCE(?, status),
        change_orders = COALESCE(?, change_orders)
      WHERE id = ?
    `, [fields.client_name, fields.client_address, fields.client_email, fields.client_phone,
        fields.project_title, fields.description, fields.quote_date, fields.markup_pct,
        subtotal.toFixed(2), total, profitMarginPct,
        status ?? null, changeOrders, req.params.id]);

    // Replace the line items with the edited list
    await conn.query("DELETE FROM quote_line_items WHERE quote_id = ?", [req.params.id]);
    await insertLineItems(conn, req.params.id, resolved);

    await conn.commit();
    res.json({ id: Number(req.params.id), subtotal: parseFloat(subtotal.toFixed(2)), total, message: "Quote updated" });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// ── PUT /api/quotes/:id/status ────────────────────────────────────────────────
// Updates proposal status: 'in_progress' | 'client_agreed' | 'completed' | 'not_interested'
router.put("/:id/status", async (req, res) => {
  const { status } = req.body;

  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(", ")}` });
  }

  try {
    const [result] = await db.query(
      "UPDATE quotes SET status = ? WHERE id = ?",
      [status, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Quote not found" });
    res.json({ message: "Status updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /api/quotes/:id ────────────────────────────────────────────────────
// Deletes a quote and all its line items (CASCADE handles line items)
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM quotes WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Quote not found" });
    res.json({ message: "Quote deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
