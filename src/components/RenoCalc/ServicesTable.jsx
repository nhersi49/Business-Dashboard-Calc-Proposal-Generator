import { useState } from "react";
import { COLORS, fmt, Btn, Modal, Field, ErrorBanner } from "../shared/UI";
import { createService, updateService, deleteService } from "../../api";

const CATEGORY_NAMES = ["Tile Installation", "Painting", "Fixtures", "Flooring", "Drywall", "Other"];

const emptyForm = { category_id: "", name: "", unit: "sq ft", labor_cost: "", material_cost: "" };

export default function ServicesTable({ services, categories, onServiceChange, onAddToQuote }) {
  const [filterCat, setFilterCat]   = useState("All");
  const [addModal, setAddModal]     = useState(false);
  const [editModal, setEditModal]   = useState(null);  // holds the service being edited
  const [form, setForm]             = useState(emptyForm);
  const [error, setError]           = useState("");
  const [saving, setSaving]         = useState(false);

  const filtered = filterCat === "All"
    ? services
    : services.filter(s => s.category === filterCat);

  function openAdd() {
    setForm({ ...emptyForm, category_id: categories[0]?.id || "" });
    setError("");
    setAddModal(true);
  }

  function openEdit(svc) {
    setForm({
      category_id:   svc.category_id,
      name:          svc.name,
      unit:          svc.unit,
      labor_cost:    svc.labor_cost,
      material_cost: svc.material_cost,
    });
    setError("");
    setEditModal(svc);
  }

  async function handleAdd() {
    if (!form.name || !form.labor_cost || !form.category_id) {
      setError("Category, name, and labor cost are required.");
      return;
    }
    setSaving(true);
    try {
      await createService({
        category_id:   parseInt(form.category_id),
        name:          form.name,
        unit:          form.unit,
        labor_cost:    parseFloat(form.labor_cost),
        material_cost: parseFloat(form.material_cost) || 0,
      });
      await onServiceChange(); // re-fetch services from backend
      setAddModal(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit() {
    setSaving(true);
    try {
      await updateService(editModal.id, {
        category_id:   parseInt(form.category_id),
        name:          form.name,
        unit:          form.unit,
        labor_cost:    parseFloat(form.labor_cost),
        material_cost: parseFloat(form.material_cost) || 0,
      });
      await onServiceChange();
      setEditModal(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Deactivate this service? It will no longer appear in the list.")) return;
    try {
      await deleteService(id);
      await onServiceChange();
    } catch (e) {
      alert(e.message);
    }
  }

  //Category table names
  const formFields = (
    <>
      <ErrorBanner message={error} />
      <Field label="Category">
        <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} style={{ width: "100%" }}>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Service Name">
        <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Backsplash tile (per sq ft)" style={{ width: "100%" }} />
      </Field>
      <Field label="Unit">
        <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="sq ft, unit, door, hr…" style={{ width: "100%" }} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        <Field label="Labor Cost ($)">
          <input type="number" value={form.labor_cost} onChange={e => setForm(f => ({ ...f, labor_cost: e.target.value }))} placeholder="0.00" style={{ width: "100%" }} />
        </Field>
        <Field label="Material Cost ($)">
          <input type="number" value={form.material_cost} onChange={e => setForm(f => ({ ...f, material_cost: e.target.value }))} placeholder="0.00" style={{ width: "100%" }} />
        </Field>
      </div>
      {form.labor_cost && (
        <div style={{ background: COLORS.accentLight, borderRadius: "8px", padding: "12px", marginBottom: "16px", fontSize: "13px" }}>
          Total/unit: {fmt((parseFloat(form.labor_cost) || 0) + (parseFloat(form.material_cost) || 0))}
        </div>
      )}
    </>
  );

  return (
    <div>
      {/* Filter bar + Add button */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {["All", ...CATEGORY_NAMES].map(cat => (
            <button key={cat} onClick={() => setFilterCat(cat)}
              style={{ padding: "5px 14px", fontSize: "12px", borderRadius: "20px", border: `1px solid ${filterCat === cat ? COLORS.accent : COLORS.border}`, background: filterCat === cat ? COLORS.accentLight : "white", color: filterCat === cat ? COLORS.accent : COLORS.muted, cursor: "pointer", fontFamily: "inherit" }}>
              {cat}
            </button>
          ))}
        </div>
        <Btn variant="accent" onClick={openAdd}>+ Add Service</Btn>
      </div>

      {/* Table */}
      <div style={{ background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
          <thead>
            <tr style={{ background: "#f5f5f3", borderBottom: `1px solid ${COLORS.border}` }}>
              {["Category", "Service", "Unit", "Labor", "Material", "Total/Unit", "Actions"].map(h => (
                <th key={h} style={{ padding: "11px 14px", textAlign: "left", fontSize: "11px", color: COLORS.muted, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ padding: "40px", textAlign: "center", color: COLORS.muted }}>No services found.</td></tr>
            )}
            {filtered.map((svc, i) => (
              <tr key={svc.id} style={{ borderBottom: i < filtered.length - 1 ? `1px solid ${COLORS.border}` : "none" }}>
                <td style={{ padding: "11px 14px" }}>
                  <span style={{ background: COLORS.accentLight, color: COLORS.accent, fontSize: "11px", padding: "3px 8px", borderRadius: "4px" }}>{svc.category}</span>
                </td>
                <td style={{ padding: "11px 14px", fontWeight: 500 }}>{svc.name}</td>
                <td style={{ padding: "11px 14px", color: COLORS.muted }}>{svc.unit}</td>
                <td style={{ padding: "11px 14px" }}>{fmt(svc.labor_cost)}</td>
                <td style={{ padding: "11px 14px" }}>{fmt(svc.material_cost)}</td>
                <td style={{ padding: "11px 14px", fontWeight: 500 }}>{fmt(parseFloat(svc.labor_cost) + parseFloat(svc.material_cost))}</td>
                <td style={{ padding: "11px 14px" }}>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <Btn small variant="ghost" onClick={() => onAddToQuote(svc)}>+ Quote</Btn>
                    <Btn small variant="ghost" onClick={() => openEdit(svc)}>Edit</Btn>
                    <Btn small variant="danger" onClick={() => handleDelete(svc.id)}>Del</Btn>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {addModal && (
        <Modal title="Add New Service" onClose={() => setAddModal(false)}>
          {formFields}
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <Btn variant="ghost" onClick={() => setAddModal(false)}>Cancel</Btn>
            <Btn variant="accent" onClick={handleAdd} disabled={saving}>{saving ? "Saving…" : "Add Service"}</Btn>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {editModal && (
        <Modal title="Edit Service" onClose={() => setEditModal(null)}>
          {formFields}
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <Btn variant="ghost" onClick={() => setEditModal(null)}>Cancel</Btn>
            <Btn variant="accent" onClick={handleEdit} disabled={saving}>{saving ? "Saving…" : "Save Changes"}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
