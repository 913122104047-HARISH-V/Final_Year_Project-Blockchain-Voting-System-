import { Link } from "react-router-dom";

export default function AuthCard({ children, title, subtitle, backTo, backLabel }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "var(--surface-2)" }}>
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div style={{
          position: "absolute", top: -200, right: -200,
          width: 600, height: 600, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(26,86,219,0.06) 0%, transparent 70%)",
        }} />
        <div style={{
          position: "absolute", bottom: -200, left: -200,
          width: 500, height: 500, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(26,86,219,0.04) 0%, transparent 70%)",
        }} />
      </div>

      <div className="w-full max-w-md relative animate-fade-in">
        {/* Logo row */}
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="flex items-center gap-2 text-sm" style={{ color: "var(--ink-muted)" }}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
              style={{ background: "var(--accent)" }}>B</div>
            <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 18 }}>BlockVote</span>
          </Link>
          {backTo && (
            <Link to={backTo} className="text-sm flex items-center gap-1" style={{ color: "var(--ink-muted)" }}>
              ← {backLabel || "Back"}
            </Link>
          )}
        </div>

        {/* Card */}
        <div className="card" style={{ boxShadow: "0 4px 32px rgba(0,0,0,0.06)" }}>
          <div className="mb-6">
            <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 28, fontWeight: 400 }}>{title}</h2>
            {subtitle && <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
