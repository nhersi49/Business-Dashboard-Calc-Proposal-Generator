import { useState, useEffect, useCallback } from "react";
import { COLORS, LoadingSpinner, ErrorBanner, Modal, Field, Btn } from "../shared/UI";
import ServicesTable from "./ServicesTable";
import QuoteBuilder from "./QuoteBuilder";
import { loadServices } from "./sampleServices";
import { todayIso } from "../ProposalGenerator/proposalStore";

// Client details are entered first, before any services (per the client meeting).
const emptyClient = () => ({ name: "", address: "", projectTitle: "", date: todayIso() });

const FONT = "'Arial', sans-serif";

const globalCss = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300&family=Playfair+Display:wght@500;700&display=swap');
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
  tr:hover td { background: #f9f9f7; }
`;

export default function RenoCalc({ onOpenProposals }) {
  const [tab, setTab]             = useState("services");
  const [services, setServices]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [quoteItems, setQuoteItems] = useState([]);
  const [markup, setMarkup]       = useState(30);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [usingSample, setUsingSample] = useState(false);
  // Lives here (not in QuoteBuilder) so it isn't lost when switching sub-tabs
  const [client, setClient]       = useState(emptyClient);

  // Add-to-quote modal state — lifted here so ServicesTable can trigger it
  const [addModal, setAddModal]   = useState(null);
  const [qtyInput, setQtyInput]   = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // Falls back to starter services if the backend isn't running
      const result = await loadServices();
      setServices(result.services);
      setCategories(result.categories);
      setUsingSample(result.usingSample);
    } catch {
      setError("Could not load services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  function handleAddToQuote(svc) {
    setAddModal(svc);
    setQtyInput(1);
    // Don't switch tabs yet — let user set qty first in the modal
  }

  function confirmAddToQuote(svc, qty) {
    setQuoteItems(q => {
      const exists = q.find(i => i.serviceId === svc.id);
      if (exists) return q.map(i => i.serviceId === svc.id ? { ...i, qty: i.qty + qty } : i);
      return [...q, { serviceId: svc.id, qty }];
    });
    setAddModal(null);
    setQtyInput(1);
    setTab("quote");
  }

  const tabs = [
    { id: "services", label: "Services & Costs" },
    { id: "quote",    label: `Quote Builder${quoteItems.length ? ` (${quoteItems.length})` : ""}` },
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ fontFamily: FONT, minHeight: "400px" }}>
      <style>{globalCss}</style>

      {/* RenoCalc sub-tab bar */}
      <div style={{ display: "flex", gap: "0", borderBottom: `1px solid ${COLORS.border}`, marginBottom: "28px" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{
              background: "none",
              border: "none",
              borderBottom: tab === t.id ? `2px solid ${COLORS.accent}` : "2px solid transparent",
              padding: "10px 20px",
              fontSize: "13px",
              color: tab === t.id ? COLORS.accent : COLORS.muted,
              cursor: "pointer",
              fontFamily: FONT,
              fontWeight: tab === t.id ? 500 : 400,
              marginBottom: "-1px",
              transition: "all 0.15s",
            }}>
            {t.label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} />

      {usingSample && (
        <div style={{ background: COLORS.accentLight, color: COLORS.accent, padding: "10px 14px", borderRadius: "8px", fontSize: "13px", marginBottom: "16px" }}>
          Showing starter services. The RenoCalc backend on port 3001 isn't running, so adding or editing services won't save, and quotes are kept in this browser only.
        </div>
      )}

      {tab === "services" && (
        <ServicesTable
          services={services}
          categories={categories}
          onServiceChange={loadData}
          onAddToQuote={handleAddToQuote}
        />
      )}

      {tab === "quote" && (
        <QuoteBuilder
          services={services}
          quoteItems={quoteItems}
          setQuoteItems={setQuoteItems}
          markup={markup}
          setMarkup={setMarkup}
          onTabChange={setTab}
          client={client}
          setClient={setClient}
          onSaved={() => setClient(emptyClient())}
          onOpenProposals={onOpenProposals}
        />
      )}

      {/* Add to quote modal */}
      {addModal && (
        <Modal title="Add to Quote" onClose={() => setAddModal(null)}>
          <div style={{ background: "#f5f5f3", borderRadius: "8px", padding: "16px", marginBottom: "20px" }}>
            <div style={{ fontWeight: 500, marginBottom: "8px" }}>{addModal.name}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", fontSize: "13px" }}>
              <div><div style={{ color: COLORS.muted, fontSize: "11px", marginBottom: "3px" }}>LABOR</div>${parseFloat(addModal.labor_cost).toFixed(2)}/{addModal.unit}</div>
              <div><div style={{ color: COLORS.muted, fontSize: "11px", marginBottom: "3px" }}>MATERIAL</div>${parseFloat(addModal.material_cost).toFixed(2)}/{addModal.unit}</div>
              <div><div style={{ color: COLORS.muted, fontSize: "11px", marginBottom: "3px" }}>BASE TOTAL</div>${(parseFloat(addModal.labor_cost) + parseFloat(addModal.material_cost)).toFixed(2)}/{addModal.unit}</div>
            </div>
          </div>
          <Field label={`Quantity (${addModal.unit})`}>
            <input type="number" min="0.01" step="0.01" value={qtyInput} onChange={e => setQtyInput(parseFloat(e.target.value) || 0)} style={{ width: "100%", fontSize: "18px" }} />
          </Field>
          <div style={{ background: COLORS.accentLight, borderRadius: "8px", padding: "14px", marginBottom: "20px" }}>
            <div style={{ fontSize: "11px", color: COLORS.muted, marginBottom: "4px" }}>LINE TOTAL at {markup}% markup</div>
            <div style={{ fontSize: "22px", fontWeight: 600, color: COLORS.accent }}>
              ${((parseFloat(addModal.labor_cost) + parseFloat(addModal.material_cost)) * (1 + markup / 100) * qtyInput).toFixed(2)}
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <Btn variant="ghost" onClick={() => setAddModal(null)}>Cancel</Btn>
            <Btn variant="accent" onClick={() => confirmAddToQuote(addModal, qtyInput)}>Add to Quote</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
