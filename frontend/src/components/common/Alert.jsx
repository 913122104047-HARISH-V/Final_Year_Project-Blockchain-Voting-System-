// FIX 1+5: Alert now shows a dismissible close button and supports a "hint" prop
// for secondary guidance text (e.g., face verification tips).
// Also visible/prominent border-left accent for easy scanning.
export default function Alert({ type = "info", message, hint, onClose }) {
  if (!message) return null;

  const styles = {
    info:    { bg: "var(--accent-light)",  border: "var(--accent)",  color: "var(--accent)",  icon: "ℹ" },
    success: { bg: "var(--success-light)", border: "var(--success)", color: "var(--success)", icon: "✓" },
    danger:  { bg: "var(--danger-light)",  border: "var(--danger)",  color: "var(--danger)",  icon: "✕" },
    warning: { bg: "var(--warning-light)", border: "var(--warning)", color: "var(--warning)", icon: "⚠" },
  };
  const s = styles[type] || styles.info;

  return (
    <div
      className="animate-fade-in"
      style={{
        background: s.bg,
        borderLeft: `4px solid ${s.border}`,
        borderRadius: "0 10px 10px 0",
        padding: "12px 14px",
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
      }}
      role="alert"
    >
      <span style={{ color: s.color, fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
        {s.icon}
      </span>
      <div style={{ flex: 1 }}>
        <p style={{ color: s.color, fontSize: 13.5, fontWeight: 500, lineHeight: 1.5 }}>
          {message}
        </p>
        {hint && (
          <p style={{ color: s.color, fontSize: 12, opacity: 0.8, marginTop: 4, lineHeight: 1.5 }}>
            💡 {hint}
          </p>
        )}
      </div>
      {onClose && (
        <button
          onClick={onClose}
          style={{
            color: s.color, opacity: 0.6, fontSize: 18, lineHeight: 1,
            background: "none", border: "none", cursor: "pointer",
            padding: 0, flexShrink: 0,
          }}
          aria-label="Dismiss"
        >
          ×
        </button>
      )}
    </div>
  );
}
