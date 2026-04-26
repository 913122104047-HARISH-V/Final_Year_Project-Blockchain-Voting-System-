import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import Alert from "../../components/common/Alert.jsx";
import { createElectionOnChain } from "../../utils/blockchain.js";
import api from "../../utils/api.js";

export default function ElectionManagement() {
  const [elections, setElections] = useState([]);
  const [states, setStates] = useState([]);
  const [constituencies, setConstituencies] = useState([]);
  const [selectedConstituencies, setSelectedConstituencies] = useState([]);
  const [form, setForm] = useState({ title: "", state_id: "", start_time: "", end_time: "" });
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [onchainLoading, setOnchainLoading] = useState(false);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");

  const load = () => api.get("/elections").then(r => setElections(r.data.data || []));
  useEffect(() => {
    load();
    api.get("/states").then(r => setStates(r.data.data || []));
  }, []);

  const loadConstituencies = (stateId) => {
    if (!stateId) return;
    api.get(`/constituencies?state_id=${stateId}`).then(r => setConstituencies(r.data.data || []));
  };

  const toggleConstituency = (id) => {
    setSelectedConstituencies(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError(""); setSuccess("");
    try {
      const { data } = await api.post("/elections", {
        ...form,
        constituency_ids: selectedConstituencies,
        start_time: new Date(form.start_time).toISOString(),
        end_time: new Date(form.end_time).toISOString(),
      });
      setSuccess("Election created in database. You can now deploy it to blockchain.");
      setShowForm(false); setForm({ title: "", state_id: "", start_time: "", end_time: "" });
      setSelectedConstituencies([]);
      load();
    } catch (e) { setError(e.response?.data?.message || "Failed"); }
    finally { setLoading(false); }
  };

  const deployToChain = async (election) => {
    setOnchainLoading(election._id); setError(""); setSuccess("");
    try {
      const { onChainId, txHash } = await createElectionOnChain(
        election.title,
        1, // stateId as uint
        new Date(election.start_time).getTime(),
        new Date(election.end_time).getTime()
      );
      await api.post(`/elections/${election._id}/set-onchain`, { on_chain_id: onChainId });
      setSuccess(`Election deployed on-chain! ID: ${onChainId}, Tx: ${txHash.slice(0, 16)}…`);
      load();
    } catch (e) { setError(e.message || "Blockchain deploy failed"); }
    finally { setOnchainLoading(null); }
  };

  const statusBadge = (s) => {
    if (s === "ACTIVE") return <span className="badge-active">Live</span>;
    if (s === "UPCOMING") return <span className="badge-upcoming">Upcoming</span>;
    return <span className="badge-ended">Ended</span>;
  };

  return (
    <AdminLayout title="Election management" subtitle="Create and manage elections">
      <div className="flex justify-end mb-6">
        <button className="btn-primary" onClick={() => { setShowForm(!showForm); setError(""); setSuccess(""); }}>
          {showForm ? "✕ Cancel" : "+ Create election"}
        </button>
      </div>

      {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}
      {success && <div className="mb-4"><Alert type="success" message={success} /></div>}

      {showForm && (
        <div className="card mb-6">
          <h3 className="font-medium mb-4">New election</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Election title</label>
              <input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Tamil Nadu General Election 2024" required />
            </div>
            <div>
              <label className="label">State</label>
              <select className="input-field" value={form.state_id} onChange={e => { setForm({ ...form, state_id: e.target.value }); loadConstituencies(e.target.value); }} required>
                <option value="">Select state</option>
                {states.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div />
            <div>
              <label className="label">Start time</label>
              <input className="input-field" type="datetime-local" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} required />
            </div>
            <div>
              <label className="label">End time</label>
              <input className="input-field" type="datetime-local" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} required />
            </div>
            {constituencies.length > 0 && (
              <div className="col-span-2">
                <label className="label">Constituencies ({selectedConstituencies.length} selected)</label>
                <div className="grid grid-cols-3 gap-2 mt-2 max-h-48 overflow-y-auto p-3 rounded-xl" style={{ background: "var(--surface-2)", border: "1px solid var(--surface-3)" }}>
                  {constituencies.map(c => (
                    <label key={c._id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={selectedConstituencies.includes(c._id)}
                        onChange={() => toggleConstituency(c._id)} />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="col-span-2">
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : "Create election"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Elections list */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--surface-3)" }}>
              {["Title", "State", "Start", "End", "Status", "On-chain", "Actions"].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {elections.map(e => (
              <tr key={e._id} className="table-row">
                <td className="px-4 py-3 font-medium">{e.title}</td>
                <td className="px-4 py-3" style={{ color: "var(--ink-muted)" }}>{e.state_id?.name}</td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-muted)" }}>{new Date(e.start_time).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--ink-muted)" }}>{new Date(e.end_time).toLocaleDateString()}</td>
                <td className="px-4 py-3">{statusBadge(e.status)}</td>
                <td className="px-4 py-3">
                  {e.on_chain_id
                    ? <span className="chain-badge">ID: {e.on_chain_id}</span>
                    : <span className="text-xs" style={{ color: "var(--ink-faint)" }}>Not deployed</span>
                  }
                </td>
                <td className="px-4 py-3">
                  {!e.on_chain_id && (
                    <button onClick={() => deployToChain(e)} disabled={onchainLoading === e._id}
                      className="text-xs px-3 py-1 rounded-lg" style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
                      {onchainLoading === e._id ? <span className="spinner" /> : "⛓ Deploy"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {elections.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center" style={{ color: "var(--ink-muted)" }}>No elections yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
