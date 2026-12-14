const express = require("express");
const router = express.Router();
const db = require("../db/connection");

// ── GET /api/services ─────────────────────────────────────────────────────────
// Returns all active services joined with their category name
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        s.id,
        s.name,
        s.unit,
        s.labor_cost,
        s.material_cost,
        s.is_active,
        s.updated_at,
        c.id   AS category_id,
        c.name AS category
      FROM services s
      JOIN categories c ON s.category_id = c.id
      WHERE s.is_active = 1
      ORDER BY c.name, s.name
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/services/:id ─────────────────────────────────────────────────────
// Returns a single service by ID
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, c.name AS category
      FROM services s
      JOIN categories c ON s.category_id = c.id
      WHERE s.id = ?
    `, [req.params.id]);

    if (rows.length === 0) return res.status(404).json({ error: "Service not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/services ────────────────────────────────────────────────────────
// Creates a new service
// Body: { category_id, name, unit, labor_cost, material_cost }
router.post("/", async (req, res) => {
  const { category_id, name, unit, labor_cost, material_cost } = req.body;

  if (!category_id || !name || !unit || labor_cost === undefined) {
    return res.status(400).json({ error: "category_id, name, unit, and labor_cost are required" });
  }

  try {
    const [result] = await db.query(`
      INSERT INTO services (category_id, name, unit, labor_cost, material_cost)
      VALUES (?, ?, ?, ?, ?)
    `, [category_id, name, unit, labor_cost, material_cost || 0]);

    res.status(201).json({ id: result.insertId, message: "Service created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PUT /api/services/:id ─────────────────────────────────────────────────────
// Updates an existing service (used to update labor or material costs)
// Body: any combination of { category_id, name, unit, labor_cost, material_cost }
router.put("/:id", async (req, res) => {
  const { category_id, name, unit, labor_cost, material_cost } = req.body;

  try {
    const [result] = await db.query(`
      UPDATE services
      SET
        category_id   = COALESCE(?, category_id),
        name          = COALESCE(?, name),
        unit          = COALESCE(?, unit),
        labor_cost    = COALESCE(?, labor_cost),
        material_cost = COALESCE(?, material_cost)
      WHERE id = ?
    `, [category_id, name, unit, labor_cost, material_cost, req.params.id]);

    if (result.affectedRows === 0) return res.status(404).json({ error: "Service not found" });
    res.json({ message: "Service updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /api/services/:id ──────────────────────────────────────────────────
// Soft-deletes a service (sets is_active = 0) so quote history is preserved
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      "UPDATE services SET is_active = 0 WHERE id = ?",
      [req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: "Service not found" });
    res.json({ message: "Service deactivated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/services/categories/all ─────────────────────────────────────────
// Returns all categories (for populating dropdowns in the UI)
router.get("/categories/all", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM categories ORDER BY name");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
