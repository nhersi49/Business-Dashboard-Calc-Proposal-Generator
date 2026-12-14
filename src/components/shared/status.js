// Proposal statuses, shared by the Proposal Generator and the Dashboard.
// Only "client_agreed" and "completed" proposals count toward the dashboard.
import { COLORS } from "./UI";

export const STATUSES = ["in_progress", "client_agreed", "completed", "not_interested"];

export const COUNTED_STATUSES = ["client_agreed", "completed"];

export const STATUS_LABELS = {
  in_progress:    "In progress",
  client_agreed:  "Client agreed",
  completed:      "Completed",
  not_interested: "No longer interested",
};

export const STATUS_STYLES = {
  completed:      { background: COLORS.successBg,   color: COLORS.success },
  client_agreed:  { background: COLORS.accentLight, color: COLORS.accent },
  in_progress:    { background: "#f0f0ee",          color: COLORS.muted },
  not_interested: { background: COLORS.dangerBg,    color: COLORS.danger },
};
