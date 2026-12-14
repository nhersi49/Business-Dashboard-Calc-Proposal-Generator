import { useState, useMemo } from "react";
import { COLORS, fmt, Btn, ErrorBanner } from "../shared/UI";
import { createProposal, proposalTotals } from "../ProposalGenerator/proposalStore";

const smallLabel = { fontSize: "11px", color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "4px" };
const cardStyle  = { background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}` };

export default function QuoteBuilder({
  services, quoteItems, setQuoteItems, markup, setMarkup, onTabChange,
  client, setClient, onSaved, onOpenProposals,
}) {
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  // Quote items as full line items (snapshot of each service's current costs)
  const lineItems = useMemo(() => quoteItems
    .map(item => {
      const svc = services.find(s => s.id === item.serviceId);
      if (!svc) return null;
      return {
        service_id:    svc.id,
        name:          svc.name,
        category:      svc.category,
        unit:          svc.unit,
        labor_cost:    parseFloat(svc.labor_cost),
        material_cost: parseFloat(svc.material_cost),
        quantity:      item.qty,
      };
    })
    .filter(Boolean), [quoteItems, services]);

  // Base cost split into labor and materials, and by category
  const totals = useMemo(() => proposalTotals({ items: lineItems, markup_pct: markup }), [lineItems, markup]);

  const setField = (field, value) => setClient(c => ({ ...c, [field]: value }));

  async function handleSave() {
    if (!client.name.trim()) { setError("Please enter a client name."); return; }
    if (lineItems.length === 0) { setError("Add at least one service to the quote."); return; }

    setSaving(true);
    setError("");
    try {
      // A saved quote goes to the Proposal Generator as an "in progress" proposal.
      // It only reaches the Dashboard once it's marked Client agreed or Completed.
      await createProposal({
        client_name:    client.name.trim(),
        client_address: client.address.trim(),
        project_title:  client.projectTitle.trim(),
        quote_date:     client.date,
        markup_pct:     markup,
        items:          lineItems,
      });
      setSavedMsg(`Quote for "${client.name.trim()}" saved to the Proposal Generator.`);
      setQuoteItems([]);
      onSaved();
      setTimeout(() => setSavedMsg(""), 6000);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "24px", alignItems: "start", textAlign: "left" }}>

      <div>
        {/* Client details: entered first so they flow into the proposal */}
        <div style={{ ...cardStyle, padding: "18px 20px", marginBottom: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h2 style={{ fontFamily: "'Arial', sans-serif", fontSize: "16px", fontWeight: 700, color: COLORS.primary, margin: 0 }}>Client Details</h2>
            <Btn variant="ghost" small onClick={() => onTabChange("services")}>← Add services</Btn>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 16px" }}>
            <div>
              <label htmlFor="qb-name" style={smallLabel}>Client Name *</label>
              <input id="qb-name" value={client.name} onChange={e => setField("name", e.target.value)} placeholder="e.g. John Smith" style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <label htmlFor="qb-project" style={smallLabel}>Project</label>
              <input id="qb-project" value={client.projectTitle} onChange={e => setField("projectTitle", e.target.value)} placeholder="e.g. Kitchen Renovation" style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <label htmlFor="qb-address" style={smallLabel}>Address</label>
              <input id="qb-address" value={client.address} onChange={e => setField("address", e.target.value)} placeholder="Project address" style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <label htmlFor="qb-date" style={smallLabel}>Date</label>
              <input id="qb-date" type="date" value={client.date} onChange={e => setField("date", e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
          </div>
        </div>

        <ErrorBanner message={error} />

        {savedMsg && (
          <div style={{ background: COLORS.successBg, color: COLORS.success, padding: "10px 14px", borderRadius: "8px", fontSize: "13px", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
            <span>✓ {savedMsg}</span>
            {onOpenProposals && <Btn small variant="ghost" onClick={onOpenProposals} style={{ background: "white" }}>Open proposals →</Btn>}
          </div>
        )}

        {lineItems.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: "center", padding: "60px", color: COLORS.muted }}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>📋</div>
            <p>No items yet. Go to <strong>Services & Costs</strong> and click <strong>+ Quote</strong>. There's no limit on how many services you can add.</p>
          </div>
        ) : (
          <div style={{ ...cardStyle, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ background: "#f5f5f3", borderBottom: `1px solid ${COLORS.border}` }}>
                  {["Service", "Unit", "Qty", "Labor", "Material", "Line Total", ""].map(h => (
                    <th key={h} style={{ padding: "11px 14px", textAlign: "left", fontSize: "11px", color: COLORS.muted, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lineItems.map((item, i) => {
                  const markedUp = (item.labor_cost + item.material_cost) * (1 + markup / 100);
                  return (
                    <tr key={item.service_id} style={{ borderBottom: i < lineItems.length - 1 ? `1px solid ${COLORS.border}` : "none", textAlign: "left" }}>
                      <td style={{ padding: "11px 14px", fontWeight: 500 }}>
                        <div>{item.name}</div>
                        <div style={{ fontSize: "11px", color: COLORS.muted }}>{item.category}</div>
                      </td>
                      <td style={{ padding: "11px 14px", color: COLORS.muted }}>{item.unit}</td>
                      <td style={{ padding: "11px 14px" }}>
                        <input type="number" min="0.01" step="0.01" value={item.quantity} aria-label={`Quantity for ${item.name}`}
                          onChange={e => setQuoteItems(q => q.map(qi => qi.serviceId === item.service_id ? { ...qi, qty: parseFloat(e.target.value) || 0 } : qi))}
                          style={{ width: "72px" }} />
                      </td>
                      <td style={{ padding: "11px 14px" }}>{fmt(item.labor_cost * item.quantity)}</td>
                      <td style={{ padding: "11px 14px" }}>{fmt(item.material_cost * item.quantity)}</td>
                      <td style={{ padding: "11px 14px", fontWeight: 500 }}>{fmt(markedUp * item.quantity)}</td>
                      <td style={{ padding: "11px 14px" }}>
                        <Btn small variant="danger" onClick={() => setQuoteItems(q => q.filter(qi => qi.serviceId !== item.service_id))}>✕</Btn>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary panel */}
      <div style={{ ...cardStyle, padding: "24px", position: "sticky", top: "20px", textAlign: "left" }}>
        <h2 style={{ fontFamily: "'Arial', sans-serif", fontSize: "18px", marginBottom: "20px" }}>Quote Summary</h2>

        <div style={{ marginBottom: "20px" }}>
          <label htmlFor="qb-markup" style={{ fontSize: "11px", color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Markup — {markup}%</label>
          <input id="qb-markup" type="range" min={0} max={100} step={1} value={markup} onChange={e => setMarkup(+e.target.value)} style={{ width: "100%", margin: "8px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: COLORS.muted }}>
            <span>0%</span><span>50%</span><span>100%</span>
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: "16px" }}>
          {[["Material Cost", fmt(totals.material)], ["Labor Cost", fmt(totals.labor)]].map(([label, val]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", fontSize: "13px" }}>
              <span style={{ color: COLORS.muted }}>{label}</span>
              <span>{val}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", fontSize: "13px", fontWeight: 600 }}>
            <span>Base Cost</span>
            <span>{fmt(totals.base)}</span>
          </div>

          {/* Base cost by category */}
          {totals.byCategory.length > 0 && (
            <div style={{ background: "#f5f5f3", borderRadius: "8px", padding: "10px 12px", marginBottom: "12px" }}>
              <div style={{ fontSize: "11px", color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>Base cost by category</div>
              {totals.byCategory.map(c => (
                <div key={c.category} style={{ fontSize: "12px", padding: "4px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>{c.category}</span>
                    <span style={{ fontWeight: 500 }}>{fmt(c.total)}</span>
                  </div>
                  <div style={{ fontSize: "11px", color: COLORS.muted }}>Labor {fmt(c.labor)} · Material {fmt(c.material)}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", fontSize: "13px" }}>
            <span style={{ color: COLORS.muted }}>Markup ({markup}%)</span>
            <span>{fmt(totals.markupAmt)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: `1px solid ${COLORS.border}`, borderBottom: `1px solid ${COLORS.border}`, margin: "8px 0" }}>
            <span style={{ fontWeight: 500 }}>Client Total</span>
            <span style={{ fontWeight: 600, fontSize: "18px", color: COLORS.accent }}>{fmt(totals.total)}</span>
          </div>
          <div style={{ background: COLORS.successBg, borderRadius: "8px", padding: "12px", marginTop: "12px" }}>
            <div style={{ fontSize: "11px", color: COLORS.success, marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Profit Margin</div>
            <div style={{ fontSize: "26px", fontWeight: 600, color: COLORS.success }}>{totals.margin.toFixed(1)}%</div>
            <div style={{ fontSize: "11px", color: COLORS.success, marginTop: "2px" }}>Your profit: {fmt(totals.markupAmt)}</div>
          </div>
        </div>

        <Btn variant="accent" style={{ width: "100%", marginTop: "16px", textAlign: "center" }} onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Quote to Proposals"}
        </Btn>
        <Btn variant="ghost" style={{ width: "100%", marginTop: "8px", textAlign: "center" }} onClick={() => setQuoteItems([])}>
          Clear Quote
        </Btn>
      </div>
    </div>
  );
}
