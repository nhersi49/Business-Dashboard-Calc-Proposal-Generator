import { useState } from "react";
import { COLORS, fmt } from "../shared/UI";
import { CHART_COLORS } from "./chartSetup";
import { getCategoryProjects } from "./calculations";

// Expenses grouped by category (Labor, Materials, ...). Click a category to
// expand it and see which projects that money went to. This helps estimate
// what a similar job will cost in the future.
export default function ExpenseBreakdown({ categories, transactions, projects }) {
  const [open, setOpen] = useState(null); // the expanded category name

  if (categories.length === 0) {
    return <p style={{ fontSize: "13px", color: COLORS.muted, padding: "12px 0" }}>No expenses in this view.</p>;
  }

  const largest = categories[0].amount;

  return (
    <div>
      {/* Column headings */}
      <div style={{ ...rowGrid, padding: "0 12px 8px", fontSize: "11px", color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: `1px solid ${COLORS.border}` }}>
        <span>Category</span>
        <span />
        <span style={{ textAlign: "right" }}>Amount</span>
        <span style={{ textAlign: "right" }}>Share</span>
      </div>

      {categories.map(c => {
        const isOpen = open === c.category;
        const projectRows = isOpen ? getCategoryProjects(transactions, projects, c.category) : [];
        return (
          <div key={c.category} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
            <button
              onClick={() => setOpen(isOpen ? null : c.category)}
              aria-expanded={isOpen}
              style={{ ...rowGrid, width: "100%", padding: "11px 12px", background: isOpen ? "#f5f5f3" : "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "13px", color: COLORS.primary, textAlign: "left" }}
            >
              <span style={{ fontWeight: 500 }}>
                <span style={{ display: "inline-block", width: "14px", color: COLORS.muted }}>{isOpen ? "▾" : "▸"}</span>
                {c.category}
              </span>
              <span style={{ background: "#f0f0ee", borderRadius: "4px", height: "8px", overflow: "hidden" }}>
                <span style={{ display: "block", height: "100%", width: `${(c.amount / largest) * 100}%`, background: CHART_COLORS.expenses, borderRadius: "4px" }} />
              </span>
              <span style={{ textAlign: "right", fontWeight: 500 }}>{fmt(c.amount)}</span>
              <span style={{ textAlign: "right", color: COLORS.muted }}>{c.share.toFixed(1)}%</span>
            </button>

            {isOpen && (
              <div style={{ background: "#fafaf8", padding: "4px 12px 10px 38px" }}>
                {projectRows.map(p => (
                  <div key={p.id} style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", padding: "6px 0", borderBottom: `1px dashed ${COLORS.border}` }}>
                    <span>{p.name}</span>
                    <span>
                      {fmt(p.amount)}
                      <span style={{ color: COLORS.muted, marginLeft: "10px", display: "inline-block", width: "48px", textAlign: "right" }}>
                        {((p.amount / c.amount) * 100).toFixed(0)}%
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const rowGrid = { display: "grid", gridTemplateColumns: "180px 1fr 120px 70px", gap: "16px", alignItems: "center" };
