import { useState, useEffect, useMemo } from "react";
import { COLORS, fmt, Btn, ErrorBanner, LoadingSpinner } from "../shared/UI";
import { STATUSES, STATUS_LABELS, STATUS_STYLES, COUNTED_STATUSES } from "../shared/status";
import { getProposal, createProposal, updateProposal, proposalTotals, emptyProposal } from "./proposalStore";
import { loadServices } from "../RenoCalc/sampleServices";
import { generateProposalPdf } from "./proposalPdf";

const smallLabel = { display: "block", fontSize: "11px", color: COLORS.muted, marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.05em" };
const card       = { background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}`, padding: "20px 24px", marginBottom: "16px" };
const cardTitle  = { fontFamily: "'Arial', sans-serif", fontSize: "16px", fontWeight: 700, color: COLORS.primary, margin: "0 0 14px" };
const full       = { width: "100%", boxSizing: "border-box" };

// Only the line items matter for deciding whether an edit is a change order.
const itemsKey = items => JSON.stringify(items.map(i => [i.service_id, Number(i.quantity), Number(i.labor_cost), Number(i.material_cost)]));

// Editable, document-style view of one proposal (not a PDF). Pre-filled from
// the quote. Add or remove services, adjust quantities and prices, then
// generate the PDF. Editing an agreed proposal records a change order.
export default function ProposalEditor({ proposalId, onBack, onCreated }) {
  const [draft, setDraft]         = useState(null);
  const [savedItems, setSavedItems] = useState("[]"); // items as last saved, for change detection
  const [savedJson, setSavedJson] = useState("");     // whole proposal as last saved, for "unsaved changes"
  const [services, setServices]   = useState([]);
  const [addId, setAddId]         = useState("");
  const [addQty, setAddQty]       = useState(1);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState("");
  const [notice, setNotice]       = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [p, svc] = await Promise.all([
          proposalId ? getProposal(proposalId) : Promise.resolve(emptyProposal()),
          loadServices(),
        ]);
        if (cancelled) return;
        const clean = { ...emptyProposal(), ...p, items: p.items || [] };
        setDraft(clean);
        setSavedItems(itemsKey(clean.items));
        setSavedJson(JSON.stringify(clean));
        setServices(svc.services);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [proposalId]);

  const totals = useMemo(() => (draft ? proposalTotals(draft) : null), [draft]);

  // Services grouped by category for the "add service" dropdown
  const grouped = useMemo(() => {
    const g = {};
    for (const s of services) (g[s.category] ||= []).push(s);
    return Object.entries(g);
  }, [services]);

  if (loading) return <LoadingSpinner />;
  if (!draft) return <><ErrorBanner message={error || "Proposal not found."} /><Btn variant="ghost" onClick={onBack}>← Back to proposals</Btn></>;

  const isNew        = !proposalId;
  const itemsChanged = itemsKey(draft.items) !== savedItems;
  const unsaved      = JSON.stringify(draft) !== savedJson;
  const agreed       = COUNTED_STATUSES.includes(draft.status);
  const savedStatus  = savedJson ? JSON.parse(savedJson).status : draft.status;
  // Changing the services on a proposal the client already agreed to = a change order
  const willBeChangeOrder = !isNew && COUNTED_STATUSES.includes(savedStatus) && itemsChanged;

  const set = (field, value) => setDraft(d => ({ ...d, [field]: value }));
  const setItem = (index, field, value) =>
    setDraft(d => ({ ...d, items: d.items.map((it, i) => (i === index ? { ...it, [field]: value } : it)) }));

  function addService() {
    const svc = services.find(s => String(s.id) === String(addId));
    const qty = Number(addQty);
    if (!svc || !(qty > 0)) return;
    setDraft(d => ({
      ...d,
      items: [...d.items, {
        service_id: svc.id, name: svc.name, category: svc.category, unit: svc.unit,
        labor_cost: parseFloat(svc.labor_cost), material_cost: parseFloat(svc.material_cost), quantity: qty,
      }],
    }));
    setAddId("");
    setAddQty(1);
  }

  // Saves and returns the saved proposal (with its id), or null if it failed.
  async function save() {
    setError("");
    if (!draft.client_name.trim()) { setError("Please enter a client name."); return null; }
    if (draft.items.length === 0) { setError("Add at least one service."); return null; }
    if (draft.items.some(i => !(Number(i.quantity) > 0))) { setError("Every service needs a quantity greater than 0."); return null; }
    if (draft.items.some(i => !(Number(i.labor_cost) >= 0) || !(Number(i.material_cost) >= 0))) { setError("Labor and material costs can't be negative."); return null; }

    setSaving(true);
    try {
      const toSave = {
        ...draft,
        items: draft.items.map(i => ({ ...i, quantity: Number(i.quantity), labor_cost: Number(i.labor_cost), material_cost: Number(i.material_cost) })),
        change_orders: willBeChangeOrder ? (draft.change_orders || 0) + 1 : draft.change_orders || 0,
      };
      if (isNew) {
        const id = await createProposal(toSave);
        // A brand-new proposal always starts "in progress"; apply another status if one was picked
        if (toSave.status !== "in_progress") await updateProposal(id, toSave);
        onCreated(id);
        return { ...toSave, id };
      }
      await updateProposal(proposalId, toSave);
      setDraft(toSave);
      setSavedItems(itemsKey(toSave.items));
      setSavedJson(JSON.stringify(toSave));
      setNotice(willBeChangeOrder ? `Saved as Change Order #${toSave.change_orders}.` : "Changes saved.");
      setTimeout(() => setNotice(""), 4000);
      return { ...toSave, id: proposalId };
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  // The PDF always matches what's saved, so unsaved edits are saved first.
  async function handlePdf() {
    const saved = unsaved || isNew ? await save() : { ...draft, id: proposalId };
    if (saved) generateProposalPdf(saved);
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "24px", alignItems: "start" }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
          <Btn variant="ghost" small onClick={() => { if (!unsaved || window.confirm("Leave without saving your changes?")) onBack(); }}>← Back to proposals</Btn>
          <span style={{ fontSize: "13px", color: COLORS.muted }}>{isNew ? "New proposal" : `Proposal #${proposalId}`}</span>
        </div>

        <ErrorBanner message={error} />

        {/* Client & project */}
        <div style={card}>
          <h2 style={cardTitle}>Client & Project</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 16px" }}>
            <div><label htmlFor="pe-name" style={smallLabel}>Client Name *</label><input id="pe-name" value={draft.client_name || ""} onChange={e => set("client_name", e.target.value)} style={full} /></div>
            <div><label htmlFor="pe-project" style={smallLabel}>Project</label><input id="pe-project" value={draft.project_title || ""} onChange={e => set("project_title", e.target.value)} placeholder="e.g. Kitchen Renovation" style={full} /></div>
            <div><label htmlFor="pe-email" style={smallLabel}>Email</label><input id="pe-email" type="email" value={draft.client_email || ""} onChange={e => set("client_email", e.target.value)} style={full} /></div>
            <div><label htmlFor="pe-phone" style={smallLabel}>Phone</label><input id="pe-phone" type="tel" value={draft.client_phone || ""} onChange={e => set("client_phone", e.target.value)} style={full} /></div>
            <div><label htmlFor="pe-address" style={smallLabel}>Address</label><input id="pe-address" value={draft.client_address || ""} onChange={e => set("client_address", e.target.value)} style={full} /></div>
            <div><label htmlFor="pe-date" style={smallLabel}>Date</label><input id="pe-date" type="date" value={draft.quote_date || ""} onChange={e => set("quote_date", e.target.value)} style={full} /></div>
          </div>
          <div style={{ marginTop: "12px" }}>
            <label htmlFor="pe-desc" style={smallLabel}>Project Description</label>
            <textarea id="pe-desc" rows={3} value={draft.description || ""} onChange={e => set("description", e.target.value)} placeholder="Describe the work for the client" style={{ ...full, resize: "vertical" }} />
          </div>
        </div>

        {/* Line items */}
        <div style={{ ...card, padding: 0, overflow: "hidden" }}>
          <h2 style={{ ...cardTitle, padding: "20px 24px 0" }}>Services</h2>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f5f5f3", borderBottom: `1px solid ${COLORS.border}`, borderTop: `1px solid ${COLORS.border}` }}>
                {["Service", "Qty", "Labor / unit", "Material / unit", "Line total", ""].map(h => (
                  <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontSize: "11px", color: COLORS.muted, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {draft.items.length === 0 && (
                <tr><td colSpan={6} style={{ padding: "28px", textAlign: "center", color: COLORS.muted }}>No services yet. Add one below.</td></tr>
              )}
              {draft.items.map((item, i) => {
                const lineTotal = ((Number(item.labor_cost) || 0) + (Number(item.material_cost) || 0)) * (1 + (Number(draft.markup_pct) || 0) / 100) * (Number(item.quantity) || 0);
                return (
                  <tr key={i} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    <td style={{ padding: "9px 12px" }}>
                      <div style={{ fontWeight: 500 }}>{item.name}</div>
                      <div style={{ fontSize: "11px", color: COLORS.muted }}>{item.category} · per {item.unit}</div>
                    </td>
                    <td style={{ padding: "9px 12px" }}><input type="number" min="0.01" step="0.01" value={item.quantity} onChange={e => setItem(i, "quantity", e.target.value)} aria-label={`Quantity for ${item.name}`} style={{ width: "70px" }} /></td>
                    <td style={{ padding: "9px 12px" }}><input type="number" min="0" step="0.01" value={item.labor_cost} onChange={e => setItem(i, "labor_cost", e.target.value)} aria-label={`Labor cost for ${item.name}`} style={{ width: "84px" }} /></td>
                    <td style={{ padding: "9px 12px" }}><input type="number" min="0" step="0.01" value={item.material_cost} onChange={e => setItem(i, "material_cost", e.target.value)} aria-label={`Material cost for ${item.name}`} style={{ width: "84px" }} /></td>
                    <td style={{ padding: "9px 12px", fontWeight: 500 }}>{fmt(lineTotal)}</td>
                    <td style={{ padding: "9px 12px" }}><Btn small variant="danger" onClick={() => setDraft(d => ({ ...d, items: d.items.filter((_, j) => j !== i) }))}>✕</Btn></td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Add a service: no limit on how many */}
          <div style={{ display: "flex", gap: "8px", alignItems: "flex-end", padding: "14px 24px 18px", background: "#fafaf8", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 260px" }}>
              <label htmlFor="pe-add" style={smallLabel}>Add service</label>
              <select id="pe-add" value={addId} onChange={e => setAddId(e.target.value)} style={full}>
                <option value="">Choose a service…</option>
                {grouped.map(([cat, list]) => (
                  <optgroup key={cat} label={cat}>
                    {list.map(s => <option key={s.id} value={s.id}>{s.name} ({fmt(parseFloat(s.labor_cost) + parseFloat(s.material_cost))}/{s.unit})</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pe-add-qty" style={smallLabel}>Qty</label>
              <input id="pe-add-qty" type="number" min="0.01" step="0.01" value={addQty} onChange={e => setAddQty(e.target.value)} style={{ width: "80px" }} />
            </div>
            <Btn variant="accent" onClick={addService} disabled={!addId}>+ Add</Btn>
          </div>
        </div>
      </div>

      {/* Right side: status, totals, actions */}
      <div style={{ background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}`, padding: "24px", position: "sticky", top: "20px" }}>
        <label htmlFor="pe-status" style={smallLabel}>Status</label>
        <select id="pe-status" value={draft.status} onChange={e => set("status", e.target.value)}
          style={{ ...full, ...STATUS_STYLES[draft.status], border: "none", fontWeight: 500, marginBottom: "6px" }}>
          {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <p style={{ fontSize: "11px", color: COLORS.muted, margin: "0 0 16px" }}>
          {agreed ? "Counts toward the Dashboard." : "Not counted on the Dashboard until Client agreed or Completed."}
        </p>

        {draft.change_orders > 0 && (
          <div style={{ fontSize: "12px", color: COLORS.muted, marginBottom: "12px" }}>Change orders so far: {draft.change_orders}</div>
        )}

        <div style={{ marginBottom: "16px" }}>
          <label htmlFor="pe-markup" style={smallLabel}>Markup %</label>
          <input id="pe-markup" type="number" min="0" max="1000" step="1" value={draft.markup_pct} onChange={e => set("markup_pct", e.target.value)} style={{ width: "100px" }} />
        </div>

        <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: "14px", fontSize: "13px" }}>
          {[["Material Cost", totals.material], ["Labor Cost", totals.labor], ["Base Cost", totals.base], [`Markup (${Number(draft.markup_pct) || 0}%)`, totals.markupAmt]].map(([label, val]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", marginBottom: "9px", fontWeight: label === "Base Cost" ? 600 : 400 }}>
              <span style={{ color: label === "Base Cost" ? COLORS.primary : COLORS.muted }}>{label}</span><span>{fmt(val)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: `1px solid ${COLORS.border}`, margin: "6px 0 4px" }}>
            <span style={{ fontWeight: 500 }}>Client Total</span>
            <span style={{ fontWeight: 600, fontSize: "18px", color: COLORS.accent }}>{fmt(totals.total)}</span>
          </div>
          <div style={{ fontSize: "12px", color: COLORS.success }}>Profit margin {totals.margin.toFixed(1)}%</div>
        </div>

        {willBeChangeOrder && (
          <div style={{ background: "#fff6e5", color: "#8a5a00", borderRadius: "8px", padding: "10px 12px", fontSize: "12px", marginTop: "14px" }}>
            ⚠ The client already agreed to this proposal. Saving these service changes records <strong>Change Order #{(draft.change_orders || 0) + 1}</strong>, and the PDF will be titled as a change order.
          </div>
        )}

        {notice && (
          <div style={{ background: COLORS.successBg, color: COLORS.success, borderRadius: "8px", padding: "10px 12px", fontSize: "12px", marginTop: "14px" }}>✓ {notice}</div>
        )}

        <Btn variant="accent" style={{ width: "100%", marginTop: "16px" }} onClick={save} disabled={saving || (!unsaved && !isNew)}>
          {saving ? "Saving…" : isNew ? "Save Proposal" : unsaved ? "Save Changes" : "All changes saved"}
        </Btn>
        <Btn style={{ width: "100%", marginTop: "8px" }} onClick={handlePdf} disabled={saving}>
          Generate PDF
        </Btn>
        <p style={{ fontSize: "11px", color: COLORS.muted, margin: "8px 0 0", textAlign: "center" }}>
          {unsaved ? "Generating the PDF saves your changes first." : "Not happy with it? Edit and generate again."}
        </p>
      </div>
    </div>
  );
}
