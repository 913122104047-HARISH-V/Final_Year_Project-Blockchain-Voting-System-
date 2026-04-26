import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import api from "../../utils/api.js";

const StatCard = ({ label, value, icon, color = "var(--accent)" }) => (
  <div className="stat-card flex items-center gap-4">
    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
      style={{ background: color + "18" }}>{icon}</div>
    <div>
      <div className="text-2xl font-semibold" style={{ fontFamily: "DM Mono, monospace" }}>{value ?? "—"}</div>
      <div className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>{label}</div>
    </div>
  </div>
);

const QuickLink = ({ to, icon, label, desc }) => (
  <Link to={to} className="card flex items-start gap-4 hover:shadow-md transition-shadow group">
    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
      style={{ background: "var(--surface-2)" }}>{icon}</div>
    <div>
      <div className="font-medium text-sm group-hover:text-blue-600 transition-colors">{label}</div>
      <div className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>{desc}</div>
    </div>
  </Link>
);

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [elections, setElections] = useState([]);

  useEffect(() => {
    api.get("/admin/stats").then(r => setStats(r.data.data)).catch(() => {});
    api.get("/elections").then(r => setElections(r.data.data?.slice(0, 3) || [])).catch(() => {});
  }, []);

  const statusBadge = (s) => {
    if (s === "ACTIVE") return <span className="badge-active">Live</span>;
    if (s === "UPCOMING") return <span className="badge-upcoming">Upcoming</span>;
    return <span className="badge-ended">Ended</span>;
  };

  return (
    <AdminLayout title={`Welcome back, ${user?.name?.split(" ")[0]}`} subtitle="Here's your system overview">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6 mb-8">
        <StatCard label="States" value={stats?.states} icon="🗺" />
        <StatCard label="Constituencies" value={stats?.constituencies} icon="📍" />
        <StatCard label="Voters" value={stats?.voters} icon="👥" />
        <StatCard label="Active elections" value={stats?.activeElections} icon="🗳" color="var(--success)" />
        <StatCard label="Completed" value={stats?.completedElections} icon="✅" color="var(--ink-muted)" />
        <StatCard label="Total votes cast" value={stats?.totalVotes} icon="⛓" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Recent elections */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg" style={{ fontFamily: "DM Serif Display, serif" }}>Recent elections</h2>
            <Link to="/admin/elections" className="text-sm" style={{ color: "var(--accent)" }}>View all →</Link>
          </div>
          <div className="card p-0 overflow-hidden">
            {elections.length === 0 ? (
              <div className="p-8 text-center" style={{ color: "var(--ink-muted)" }}>
                <div className="text-2xl mb-2">🗳</div>
                <p className="text-sm">No elections yet. <Link to="/admin/elections" style={{ color: "var(--accent)" }}>Create one</Link></p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--surface-3)", background: "var(--surface-2)" }}>
                    <th className="text-left px-5 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>Title</th>
                    <th className="text-left px-5 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>State</th>
                    <th className="text-left px-5 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {elections.map(e => (
                    <tr key={e._id} className="table-row">
                      <td className="px-5 py-3 font-medium">{e.title}</td>
                      <td className="px-5 py-3" style={{ color: "var(--ink-muted)" }}>{e.state_id?.name}</td>
                      <td className="px-5 py-3">{statusBadge(e.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Quick links */}
        <div>
          <h2 className="text-lg mb-4" style={{ fontFamily: "DM Serif Display, serif" }}>Quick actions</h2>
          <div className="flex flex-col gap-3">
            <QuickLink to="/admin/elections" icon="🗳" label="Create election" desc="Set up a new election" />
            <QuickLink to="/admin/voters" icon="👥" label="Add voters" desc="Register new voters" />
            <QuickLink to="/admin/candidates" icon="🧑‍💼" label="Add candidates" desc="Register election candidates" />
            <QuickLink to="/admin/election-control" icon="⏱" label="Election control" desc="Start, pause or end elections" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
