// Small reusable UI pieces shared across RenoCalc components

export const COLORS = {
  primary:    "#1a1a1a",
  accent:     "#145c94",
  accentLight:"#a1cdee",
  muted:      "#666",
  border:     "#e0e0e0",
  bg:         "#fafaf8",
  white:      "#ffffff",
  success:    "#2d6a4f",
  successBg:  "#d8f3dc",
  danger:     "#c1121f",
  dangerBg:   "#ffe8e8",
};

export function fmt(n) {
  return `$${Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

export function Btn({ children, onClick, variant = "default", small, style, disabled }) {
  const base = {
    padding: small ? "6px 14px" : "9px 18px",
    fontSize: small ? "12px" : "13px",
    border: "none",
    borderRadius: "6px",
    fontWeight: 500,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1,
    fontFamily: "inherit",
    transition: "opacity 0.15s",
    ...style,
  };
  const variants = {
    default: { background: COLORS.primary,  color: "white" },
    accent:  { background: COLORS.accent,   color: "white" },
    ghost:   { background: "transparent",   color: COLORS.muted, border: `1px solid ${COLORS.border}` },
    danger:  { background: COLORS.danger,   color: "white" },
  };
  return (
    <button style={{ ...base, ...variants[variant] }} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Modal({ title, children, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "white", borderRadius: "12px", padding: "28px", width: "520px", maxWidth: "95vw", maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "20px", fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: "22px", cursor: "pointer", color: COLORS.muted }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <div style={{ marginBottom: "14px" }}>
      <label style={{ display: "block", fontSize: "11px", color: COLORS.muted, marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div style={{ background: "#ffe8e8", color: "#c1121f", padding: "10px 14px", borderRadius: "8px", fontSize: "13px", marginBottom: "16px" }}>
      ⚠ {message}
    </div>
  );
}

export function LoadingSpinner() {
  return (
    <div style={{ textAlign: "center", padding: "60px", color: COLORS.muted }}>
      <div style={{ fontSize: "24px", marginBottom: "12px" }}>⏳</div>
      <p>Loading...</p>
    </div>
  );
}
