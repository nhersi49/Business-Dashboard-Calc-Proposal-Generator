import { useState, useEffect, useCallback, useMemo } from "react";
import { COLORS, LoadingSpinner, Btn } from "../shared/UI";
import SummaryCards from "./SummaryCards";
import RevenueExpensesChart from "./RevenueExpensesChart";
import ProfitByProjectChart from "./ProfitByProjectChart";
import ProjectTable from "./ProjectTable";
import ExpenseBreakdown from "./ExpenseBreakdown";
import { downloadYearCsv } from "./exportCsv";
import { fetchDashboardProjects, fetchDashboardTransactions } from "../../api";
import { sampleProjects, sampleTransactions } from "./sampleData";
import { localDashboardData } from "../ProposalGenerator/proposalStore";
import {
  normalizeTransactions,
  getDateRange,
  filterTransactions,
  getTotals,
  getProjectPerformance,
  getMonthlyTotals,
  getCategoryBreakdown,
  getYears,
  isCounted,
} from "./calculations";

const FONT = "'Arial', sans-serif";

// Same form styling RenoCalc uses, so inputs look identical across tabs.
const globalCss = `
  input, select, textarea {
    font-family: ${FONT};
    font-size: 13px;
    border: 1px solid #e0e0e0;
    border-radius: 6px;
    padding: 8px 10px;
    background: white;
    color: #1a1a1a;
    outline: none;
    transition: border-color 0.15s;
  }
  input:focus, select:focus { border-color: #1b75bb; }
  tbody tr:hover td { background: #f9f9f7; }
`;

const DATE_OPTIONS = [
  { id: "all",      label: "All Dates" },
  { id: "last30",   label: "Last 30 days" },
  { id: "last90",   label: "Last 90 days" },
  { id: "thisYear", label: "This year" },
  { id: "custom",   label: "Custom range" },
];

const filterLabel = { display: "block", fontSize: "11px", color: COLORS.muted, marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.05em" };
const card        = { background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}`, padding: "20px 24px", marginBottom: "24px" };
const cardTitle   = { fontFamily: FONT, fontSize: "16px", fontWeight: 700, color: COLORS.primary, margin: "0 0 2px" };
const cardNote    = { fontSize: "12px", color: COLORS.muted, margin: "0 0 12px" };

export default function Dashboard() {
  const [projects, setProjects]         = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [usingSample, setUsingSample]   = useState(false);
  const [lastUpdated, setLastUpdated]   = useState(null);

  // Filters
  const [projectId, setProjectId]   = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo]     = useState("");
  const [exportYear, setExportYear] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projs, txns] = await Promise.all([fetchDashboardProjects(), fetchDashboardTransactions()]);
      setProjects(projs);
      setTransactions(normalizeTransactions(txns));
      setUsingSample(false);
    } catch {
      // Backend routes are not built yet (or the server is off): show sample
      // data so the dashboard still works, and tell the user that's what it is.
      // Proposals saved in this browser (while the backend is off) are added too.
      const local = localDashboardData();
      setProjects([...sampleProjects, ...local.projects]);
      setTransactions(normalizeTransactions([...sampleTransactions, ...local.transactions]));
      setUsingSample(true);
    } finally {
      setLastUpdated(new Date());
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Only signed ("client agreed") or completed proposals count toward the numbers.
  const countedProjects = useMemo(() => projects.filter(isCounted), [projects]);
  const pendingCount    = projects.length - countedProjects.length;
  const countedTransactions = useMemo(() => {
    const ids = new Set(countedProjects.map(p => Number(p.id)));
    return transactions.filter(t => ids.has(t.project_id));
  }, [transactions, countedProjects]);

  // Everything below is recalculated whenever the data or a filter changes.
  const filtered = useMemo(() => {
    const range = getDateRange(dateFilter, customFrom, customTo);
    return filterTransactions(countedTransactions, projectId, range);
  }, [countedTransactions, projectId, dateFilter, customFrom, customTo]);

  const totals      = useMemo(() => getTotals(filtered), [filtered]);
  const projectRows = useMemo(() => getProjectPerformance(filtered, countedProjects), [filtered, countedProjects]);
  const monthly     = useMemo(() => getMonthlyTotals(filtered), [filtered]);
  const categories  = useMemo(() => getCategoryBreakdown(filtered), [filtered]);

  const years = useMemo(() => getYears(countedTransactions), [countedTransactions]);
  const selectedYear = exportYear || years[0] || "";

  const filtersActive = projectId !== "all" || dateFilter !== "all";

  function resetFilters() {
    setProjectId("all");
    setDateFilter("all");
    setCustomFrom("");
    setCustomTo("");
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ fontFamily: FONT, minHeight: "400px", textAlign: "left", color: COLORS.primary }}>
      <style>{globalCss}</style>

      {usingSample && (
        <div style={{ background: COLORS.accentLight, color: COLORS.accent, padding: "10px 14px", borderRadius: "8px", fontSize: "13px", marginBottom: "16px" }}>
          Showing sample data. The dashboard could not reach the backend on port 3001, so these numbers are examples, plus any proposals saved in this browser.
        </div>
      )}

      {/* Filter bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end" }}>
          <div>
            <label htmlFor="dash-project" style={filterLabel}>Project</label>
            <select id="dash-project" value={projectId} onChange={e => setProjectId(e.target.value)} style={{ minWidth: "200px" }}>
              <option value="all">All Projects</option>
              {countedProjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="dash-date" style={filterLabel}>Date</label>
            <select id="dash-date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} style={{ minWidth: "160px" }}>
              {DATE_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
          {dateFilter === "custom" && (
            <>
              <div>
                <label htmlFor="dash-from" style={filterLabel}>From</label>
                <input id="dash-from" type="date" value={customFrom} max={customTo || undefined} onChange={e => setCustomFrom(e.target.value)} />
              </div>
              <div>
                <label htmlFor="dash-to" style={filterLabel}>To</label>
                <input id="dash-to" type="date" value={customTo} min={customFrom || undefined} onChange={e => setCustomTo(e.target.value)} />
              </div>
            </>
          )}
          {filtersActive && <Btn variant="ghost" onClick={resetFilters}>Clear filters</Btn>}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: "12px", flexWrap: "wrap" }}>
          {years.length > 0 && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: "8px" }}>
              <div>
                <label htmlFor="dash-year" style={filterLabel}>Export year</label>
                <select id="dash-year" value={selectedYear} onChange={e => setExportYear(e.target.value)}>
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <Btn variant="ghost" onClick={() => downloadYearCsv(selectedYear, countedTransactions, countedProjects)}>
                Download CSV
              </Btn>
            </div>
          )}
          {lastUpdated && (
            <span style={{ fontSize: "11px", color: COLORS.muted }}>
              Updated {lastUpdated.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
            </span>
          )}
          <Btn variant="accent" onClick={loadData}>Refresh</Btn>
        </div>
      </div>

      {pendingCount > 0 && (
        <p style={{ fontSize: "12px", color: COLORS.muted, margin: "-8px 0 16px" }}>
          Counting signed and completed jobs only. {pendingCount} proposal{pendingCount === 1 ? " is" : "s are"} still pending or declined and not included.
        </p>
      )}

      <SummaryCards totals={totals} transactionCount={filtered.length} />

      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px", color: COLORS.muted, background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}` }}>
          <div style={{ fontSize: "32px", marginBottom: "12px" }}>📊</div>
          <p>No transactions match these filters. Try a different project or date range.</p>
        </div>
      ) : (
        <>
          <div style={card}>
            <h2 style={cardTitle}>Revenue vs Expenses</h2>
            <p style={cardNote}>Monthly totals for the selected project and dates</p>
            <RevenueExpensesChart monthly={monthly} />
          </div>

          <div style={card}>
            <h2 style={cardTitle}>Expenses by Category</h2>
            <p style={cardNote}>Where the money goes. Click a category to see which projects it came from.</p>
            <ExpenseBreakdown categories={categories} transactions={filtered} projects={countedProjects} />
          </div>

          <div style={card}>
            <h2 style={cardTitle}>Profit by Project</h2>
            <p style={cardNote}>Revenue minus expenses, most profitable first</p>
            <ProfitByProjectChart rows={projectRows} />
          </div>

          <h2 style={cardTitle}>Project Performance</h2>
          <p style={cardNote}>Click a project to see its expenses by category</p>
          <ProjectTable rows={projectRows} totals={totals} />
        </>
      )}
    </div>
  );
}
