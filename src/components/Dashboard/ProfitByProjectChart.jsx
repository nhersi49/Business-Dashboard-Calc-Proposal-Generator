import { Bar } from "react-chartjs-2";
import { COLORS } from "../shared/UI";
import { CHART_COLORS, fmtAxis, tooltipStyle, fmt } from "./chartSetup";

// Horizontal bars, most profitable project first, so project names stay readable.
export default function ProfitByProjectChart({ rows }) {
  const sorted = [...rows].sort((a, b) => b.profit - a.profit);

  const data = {
    labels: sorted.map(r => r.name),
    datasets: [
      {
        label: "Profit",
        data: sorted.map(r => r.profit),
        backgroundColor: CHART_COLORS.profit,
        borderRadius: 4,
        maxBarThickness: 22,
      },
    ],
  };

  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }, // one series, the card title already names it
      tooltip: {
        ...tooltipStyle,
        callbacks: {
          label: ctx => {
            const row = sorted[ctx.dataIndex];
            const margin = row.margin === null ? "" : ` (${row.margin.toFixed(1)}% margin)`;
            return ` Profit: ${fmt(row.profit)}${margin}`;
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: CHART_COLORS.grid },
        border: { display: false },
        ticks: { callback: fmtAxis, maxTicksLimit: 7 },
      },
      y: { grid: { display: false }, border: { color: CHART_COLORS.grid }, ticks: { color: COLORS.primary } },
    },
  };

  // Grow with the number of projects so bars never get squeezed.
  const height = Math.max(160, sorted.length * 40 + 50);

  return (
    <div style={{ height: `${height}px` }}>
      <Bar data={data} options={options} />
    </div>
  );
}
