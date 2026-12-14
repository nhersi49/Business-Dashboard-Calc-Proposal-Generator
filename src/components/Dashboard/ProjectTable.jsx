import { Fragment, useState } from "react";
import { COLORS, fmt } from "../shared/UI";
import { STATUS_LABELS, STATUS_STYLES } from "../shared/status";

const HEADERS = [
  { label: "Project",  align: "left"  },
  { label: "Status",   align: "left"  },
  { label: "Revenue",  align: "right" },
  { label: "Expenses", align: "right" },
  { label: "Profit",   align: "right" },
  { label: "Margin",   align: "right" },
];


export function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span style={{ ...STATUS_STYLES[status], fontSize: "11px", padding: "3px 8px", borderRadius: "4px", whiteSpace: "nowrap" }}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

const cell = { padding: "11px 14px", textAlign: "right" };

// Click a project row to see its expenses split by category.
export default function ProjectTable({ rows, totals }) {
  const [openId, setOpenId] = useState(null);

  return (
    <div style={{ background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
        <thead>
          <tr style={{ background: "#f5f5f3", borderBottom: `1px solid ${COLORS.border}` }}>
            {HEADERS.map(h => (
              <th key={h.label} style={{ padding: "11px 14px", textAlign: h.align, fontSize: "11px", color: COLORS.muted, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={HEADERS.length} style={{ padding: "40px", textAlign: "center", color: COLORS.muted }}>No projects found for these filters.</td></tr>
          )}
          {rows.map(row => {
            const isOpen = openId === row.id;
            return (
              <Fragment key={row.id}>
                <tr
                  onClick={() => setOpenId(isOpen ? null : row.id)}
                  style={{ borderBottom: `1px solid ${COLORS.border}`, cursor: "pointer" }}
                  title="Click to see expenses by category"
                >
                  <td style={{ ...cell, textAlign: "left", fontWeight: 500 }}>
                    <span style={{ display: "inline-block", width: "14px", color: COLORS.muted }}>{isOpen ? "▾" : "▸"}</span>
                    {row.name}
                  </td>
                  <td style={{ ...cell, textAlign: "left" }}><StatusBadge status={row.status} /></td>
                  <td style={cell}>{fmt(row.revenue)}</td>
                  <td style={cell}>{fmt(row.expenses)}</td>
                  <td style={{ ...cell, fontWeight: 500, color: row.profit < 0 ? COLORS.danger : COLORS.success }}>{fmt(row.profit)}</td>
                  <td style={{ ...cell, color: COLORS.muted }}>{row.margin === null ? "n/a" : `${row.margin.toFixed(1)}%`}</td>
                </tr>

                {isOpen && (
                  <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    <td colSpan={HEADERS.length} style={{ padding: "10px 14px 14px 42px", background: "#fafaf8" }}>
                      <div style={{ fontSize: "11px", color: COLORS.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px" }}>
                        Expenses by category
                      </div>
                      {row.categories.length === 0 ? (
                        <span style={{ fontSize: "12px", color: COLORS.muted }}>No expenses recorded.</span>
                      ) : (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                          {row.categories.map(c => (
                            <span key={c.category} style={{ background: "white", border: `1px solid ${COLORS.border}`, borderRadius: "6px", padding: "6px 10px", fontSize: "12px" }}>
                              {c.category}: <strong style={{ fontWeight: 600 }}>{fmt(c.amount)}</strong>
                              <span style={{ color: COLORS.muted }}> · {c.share.toFixed(0)}%</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
        {rows.length > 1 && (
          <tfoot>
            <tr style={{ background: "#f5f5f3" }}>
              <td style={{ ...cell, textAlign: "left", fontWeight: 600 }}>Total</td>
              <td />
              <td style={{ ...cell, fontWeight: 600 }}>{fmt(totals.revenue)}</td>
              <td style={{ ...cell, fontWeight: 600 }}>{fmt(totals.expenses)}</td>
              <td style={{ ...cell, fontWeight: 600, color: totals.profit < 0 ? COLORS.danger : COLORS.success }}>{fmt(totals.profit)}</td>
              <td style={{ ...cell, color: COLORS.muted }}>{totals.margin === null ? "n/a" : `${totals.margin.toFixed(1)}%`}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
