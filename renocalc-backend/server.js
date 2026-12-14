const express = require("express");
const cors = require("cors");
require("dotenv").config();

const servicesRouter = require("./routes/services");
const quotesRouter   = require("./routes/quotes");
const dashboardRouter = require("./routes/dashboard");

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────────────────────

// CORS allows the React front-end (running on a different port) to talk to this server
app.use(cors({
  // 5173 is the Vite dev server (npm run dev); 3000 kept for older setups
  origin: ["http://localhost:5173", "http://localhost:3000"],
}));

// Parse incoming JSON request bodies
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/services", servicesRouter);
app.use("/api/quotes",   quotesRouter);
app.use("/api/dashboard", dashboardRouter);

// Health check — visit http://localhost:3001/api/health to confirm the server is running
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "RenoCalc API is running" });
});

// ── 404 catch-all ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`RenoCalc API running at http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
