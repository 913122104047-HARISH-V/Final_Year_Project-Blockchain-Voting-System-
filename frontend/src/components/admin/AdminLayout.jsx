import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const nav = [
  { to: "/admin/dashboard", icon: "⊞", label: "Dashboard" },
  { to: "/admin/elections", icon: "🗳", label: "Elections" },
  { to: "/admin/election-control", icon: "⏱", label: "Election Control" },
  { to: "/admin/states", icon: "🗺", label: "States" },
  { to: "/admin/constituencies", icon: "📍", label: "Constituencies" },
  { to: "/admin/voters", icon: "👥", label: "Voters" },
  { to: "/admin/parties", icon: "🏛", label: "Parties" },
  { to: "/admin/candidates", icon: "🧑‍💼", label: "Candidates" },
  { to: "/admin/results", icon: "📊", label: "Results" },
];

export default function AdminLayout({ children, title, subtitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => { logout(); navigate("/"); };

  return (
    <div className="flex min-h-screen" style={{ background: "var(--surface-2)" }}>
      {/* Sidebar */}
      <aside
        className="flex flex-col transition-all duration-200"
        style={{
          width: collapsed ? 64 : 220,
          background: "var(--surface)",
          borderRight: "1px solid var(--surface-3)",
          flexShrink: 0,
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 px-4 py-5" style={{ borderBottom: "1px solid var(--surface-3)" }}>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
            style={{ background: "var(--accent)" }}>B</div>
          {!collapsed && (
            <div>
              <div className="text-sm font-semibold" style={{ fontFamily: "DM Serif Display, serif" }}>BlockVote</div>
              <div className="text-xs" style={{ color: "var(--ink-faint)" }}>Admin Panel</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 flex flex-col gap-0.5 overflow-y-auto">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
              title={collapsed ? item.label : ""}
            >
              <span className="text-base flex-shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User + collapse */}
        <div className="p-2" style={{ borderTop: "1px solid var(--surface-3)" }}>
          {!collapsed && (
            <div className="flex items-center gap-2 px-2 py-2 mb-1">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium text-white flex-shrink-0"
                style={{ background: "var(--accent)" }}>
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{user?.name}</div>
                <div className="text-xs truncate" style={{ color: "var(--ink-faint)" }}>Admin</div>
              </div>
            </div>
          )}
          <button onClick={handleLogout} className="sidebar-link w-full">
            <span>⬡</span>
            {!collapsed && <span>Logout</span>}
          </button>
          <button onClick={() => setCollapsed(!collapsed)} className="sidebar-link w-full mt-0.5">
            <span>{collapsed ? "→" : "←"}</span>
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-10 flex items-center justify-between px-8 py-4"
          style={{ background: "var(--surface)", borderBottom: "1px solid var(--surface-3)" }}>
          <div>
            <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 22, fontWeight: 400 }}>{title}</h1>
            {subtitle && <p className="text-sm mt-0.5" style={{ color: "var(--ink-muted)" }}>{subtitle}</p>}
          </div>
          <span className="chain-badge">Sepolia Testnet</span>
        </header>

        {/* Content */}
        <div className="flex-1 p-8 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
