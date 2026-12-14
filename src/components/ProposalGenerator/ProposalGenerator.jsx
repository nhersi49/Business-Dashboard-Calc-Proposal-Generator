import { useState, useEffect, useCallback, useMemo } from "react";
import { COLORS, fmt, Btn, ErrorBanner, LoadingSpinner } from "../shared/UI";
import { STATUSES, STATUS_LABELS, STATUS_STYLES } from "../shared/status";
import { listProposals, setProposalStatus, removeProposal, getStorageMode } from "./proposalStore";
import ProposalEditor from "./ProposalEditor";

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
  input:focus, select:focus, textarea:focus { border-color: #1b75bb; }
  tbody tr:hover td { background: #f9f9f7; }
`;

// List of all proposals. Quotes saved in RenoCalc show up here as "In progress".
// Change a status from the list, or open a proposal to edit it and make the PDF.
export default function ProposalGenerator() {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [mode, setMode]           = useState("api");
  const [filter, setFilter]       = useState("all");
  const [editing, setEditing]     = useState(null); // proposal id, "new", or null for the list

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setMode(await getStorageMode());
      setProposals(await listProposals());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { all: proposals.length };
    for (const s of STATUSES) c[s] = proposals.filter(p => p.status === s).length;
    return c;
  }, [proposals]);

  const shown = filter === "all" ? proposals : proposals.filter(p => p.status === filter);

  async function changeStatus(id, status) {
    try {
      await setProposalStatus(id, status);
      setProposals(list => list.map(p => (p.id === id ? { ...p, status } : p)));
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDelete(p) {
    if (!window.confirm(`Delete the proposal for ${p.client_name || "this client"}? This can't be undone.`)) return;
    try {
      await removeProposal(p.id);
      setProposals(list => list.filter(x => x.id !== p.id));
    } catch (e) {
      setError(e.message);
    }
  }

  if (editing !== null) {
    return (
      <div style={{ fontFamily: FONT, textAlign: "left", color: COLORS.primary }}>
        <style>{globalCss}</style>
        <ProposalEditor
          proposalId={editing === "new" ? null : editing}
          onBack={() => { setEditing(null); load(); }}
          onCreated={id => setEditing(id)}
        />
      </div>
    );
  }

  return (
    <div style={{ fontFamily: FONT, minHeight: "400px", textAlign: "left", color: COLORS.primary }}>
      <style>{globalCss}</style>

      {mode === "local" && (
        <div style={{ background: COLORS.accentLight, color: COLORS.accent, padding: "10px 14px", borderRadius: "8px", fontSize: "13px", marginBottom: "16px" }}>
          The RenoCalc backend on port 3001 isn't running, so proposals are saved in this browser only. Start the backend to save them to the database.
        </div>
      )}

      <ErrorBanner message={error} />

      {/* Status filter + new proposal */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {["all", ...STATUSES].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              style={{ padding: "5px 14px", fontSize: "12px", borderRadius: "20px", border: `1px solid ${filter === s ? COLORS.accent : COLORS.border}`, background: filter === s ? COLORS.accentLight : "white", color: filter === s ? COLORS.accent : COLORS.muted, cursor: "pointer", fontFamily: "inherit" }}>
              {s === "all" ? "All" : STATUS_LABELS[s]} ({counts[s]})
            </button>
          ))}
        </div>
        <Btn variant="accent" onClick={() => setEditing("new")}>+ New Proposal</Btn>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div style={{ background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f5f5f3", borderBottom: `1px solid ${COLORS.border}` }}>
                {[["#", "left"], ["Client", "left"], ["Project", "left"], ["Date", "left"], ["Total", "right"], ["Status", "left"], ["Actions", "left"]].map(([h, align]) => (
                  <th key={h} style={{ padding: "11px 14px", textAlign: align, fontSize: "11px", color: COLORS.muted, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: "48px", textAlign: "center", color: COLORS.muted }}>
                    <div style={{ fontSize: "28px", marginBottom: "10px" }}>📄</div>
                    {proposals.length === 0
                      ? <>No proposals yet. Build a quote in <strong>RenoCalc</strong> and click <strong>Save Quote to Proposals</strong>, or start one with <strong>+ New Proposal</strong>.</>
                      : "No proposals with this status."}
                  </td>
                </tr>
              )}
              {shown.map((p, i) => (
                <tr key={p.id} style={{ borderBottom: i < shown.length - 1 ? `1px solid ${COLORS.border}` : "none" }}>
                  <td style={{ padding: "11px 14px", color: COLORS.muted }}>{p.id}</td>
                  <td style={{ padding: "11px 14px", fontWeight: 500 }}>
                    {p.client_name || "—"}
                    {p.change_orders > 0 && <div style={{ fontSize: "11px", color: COLORS.muted, fontWeight: 400 }}>Change order #{p.change_orders}</div>}
                  </td>
                  <td style={{ padding: "11px 14px" }}>{p.project_title || <span style={{ color: COLORS.muted }}>—</span>}</td>
                  <td style={{ padding: "11px 14px", color: COLORS.muted, whiteSpace: "nowrap" }}>{p.quote_date}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", fontWeight: 500 }}>{fmt(p.total)}</td>
                  <td style={{ padding: "11px 14px" }}>
                    <select
                      value={p.status}
                      onChange={e => changeStatus(p.id, e.target.value)}
                      aria-label={`Status for ${p.client_name}`}
                      style={{ ...STATUS_STYLES[p.status], border: "none", fontSize: "12px", fontWeight: 500, padding: "5px 8px", cursor: "pointer" }}
                    >
                      {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                    </select>
                  </td>
                  <td style={{ padding: "11px 14px" }}>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <Btn small variant="ghost" onClick={() => setEditing(p.id)}>View / Edit</Btn>
                      <Btn small variant="danger" onClick={() => handleDelete(p)}>Del</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p style={{ fontSize: "12px", color: COLORS.muted, marginTop: "12px" }}>
        Only proposals marked <strong>Client agreed</strong> or <strong>Completed</strong> count toward the Dashboard.
      </p>
    </div>
  );
}
