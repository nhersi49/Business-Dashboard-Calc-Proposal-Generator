import { Bar } from "react-chartjs-2";
import { CHART_COLORS, fmtAxis, tooltipStyle, fmt } from "./chartSetup";

// Grouped bars: revenue next to expenses for each month.
export default function RevenueExpensesChart({ monthly }) {
  // Keep each month's two bars close together, even when only a few months show.
  const groupWidth = Math.min(0.6, 0.12 * monthly.length);

  const data = {
    labels: monthly.map(m => m.label),
    datasets: [
      { label: "Revenue",  data: monthly.map(m => m.revenue),  backgroundColor: CHART_COLORS.revenue,  borderRadius: 4, maxBarThickness: 40, categoryPercentage: groupWidth, barPercentage: 0.9 },
      { label: "Expenses", data: monthly.map(m => m.expenses), backgroundColor: CHART_COLORS.expenses, borderRadius: 4, maxBarThickness: 40, categoryPercentage: groupWidth, barPercentage: 0.9 },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: { usePointStyle: true, pointStyle: "rectRounded", boxWidth: 10, boxHeight: 10, padding: 16 },
      },
      tooltip: {
        ...tooltipStyle,
        callbacks: {
          label: ctx => ` ${ctx.dataset.label}: ${fmt(ctx.parsed.y)}`,
          footer: items => {
            const revenue  = items.find(i => i.dataset.label === "Revenue")?.parsed.y || 0;
            const expenses = items.find(i => i.dataset.label === "Expenses")?.parsed.y || 0;
            return `Profit: ${fmt(revenue - expenses)}`;
          },
        },
      },
    },
    scales: {
      x: { grid: { display: false }, border: { color: CHART_COLORS.grid } },
      y: {
        beginAtZero: true,
        grid: { color: CHART_COLORS.grid },
        border: { display: false },
        ticks: { callback: fmtAxis, maxTicksLimit: 6 },
      },
    },
  };

  return (
    <div style={{ height: "300px" }}>
      <Bar data={data} options={options} />
    </div>
  );
}
