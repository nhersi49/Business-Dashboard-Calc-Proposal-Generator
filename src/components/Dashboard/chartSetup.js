// Chart.js setup shared by the dashboard charts.
// Chart.js only includes the pieces you register, which keeps the bundle small.

import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from "chart.js";
import { COLORS, fmt } from "../shared/UI";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

ChartJS.defaults.font.family = "Arial, sans-serif";
ChartJS.defaults.font.size = 12;
ChartJS.defaults.color = COLORS.muted;

// Series colors. Revenue uses the app accent; expenses is a contrasting orange
// (checked to stay distinguishable for color-blind users).
export const CHART_COLORS = {
  revenue:  COLORS.accent,
  expenses: "#c96a1b",
  profit:   COLORS.accent,
  grid:     "#eeeeec",
};

// Short axis labels: 25000 -> $25k
export function fmtAxis(value) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1000) return `${sign}$${Math.round(abs / 100) / 10}k`;
  return `${sign}$${abs}`;
}

export const tooltipStyle = {
  backgroundColor: COLORS.primary,
  padding: 10,
  cornerRadius: 6,
  boxPadding: 4,
  usePointStyle: true,
};

export { fmt };
