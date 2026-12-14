import { COLORS, fmt } from "../shared/UI";

const labelStyle = { fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" };
const valueStyle = { fontSize: "26px", fontWeight: 600 };
const noteStyle  = { fontSize: "11px", marginTop: "4px" };

export default function SummaryCards({ totals, transactionCount }) {
  const isLoss = totals.profit < 0;
  const profitColor = isLoss ? COLORS.danger : COLORS.success;
  const profitBg    = isLoss ? COLORS.dangerBg : COLORS.successBg;

  const card = { background: "white", borderRadius: "10px", border: `1px solid ${COLORS.border}`, padding: "20px 24px" };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "24px" }}>
      <div style={card}>
        <div style={{ ...labelStyle, color: COLORS.muted }}>Revenue</div>
        <div style={{ ...valueStyle, color: COLORS.primary }}>{fmt(totals.revenue)}</div>
        <div style={{ ...noteStyle, color: COLORS.muted }}>Money coming in</div>
      </div>

      <div style={card}>
        <div style={{ ...labelStyle, color: COLORS.muted }}>Expenses</div>
        <div style={{ ...valueStyle, color: COLORS.primary }}>{fmt(totals.expenses)}</div>
        <div style={{ ...noteStyle, color: COLORS.muted }}>
          {transactionCount} transaction{transactionCount === 1 ? "" : "s"} in this view
        </div>
      </div>

      <div style={{ ...card, background: profitBg, border: `1px solid ${profitBg}` }}>
        <div style={{ ...labelStyle, color: profitColor }}>{isLoss ? "Loss" : "Profit"}</div>
        <div style={{ ...valueStyle, color: profitColor }}>{fmt(totals.profit)}</div>
        <div style={{ ...noteStyle, color: profitColor }}>
          {totals.margin === null ? "No revenue in this view" : `Profit margin: ${totals.margin.toFixed(1)}%`}
        </div>
      </div>
    </div>
  );
}
