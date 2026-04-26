import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import Alert from "../../components/common/Alert.jsx";
import api from "../../utils/api.js";

export default function PartyManagement() {
  const [parties, setParties] = useState([]);
  const [elections, setElections] = useState([]);
  const [selectedElection, setSelectedElection] = useState("");
  const [form, setForm] = useState({ election_id: "", name: "", symbol: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");

  const load = () => {
    if (!selectedElection) return;
    api.get(`/parties?election_id=${selectedElection}`).then(r => setParties(r.data.data || []));
  };
  useEffect(() => { api.get("/elections").then(r => setElections(r.data.data || [])); }, []);
  useEffect(() => { load(); }, [selectedElection]);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError(""); setSuccess("");
    try {
      await api.post("/parties", { ...form, election_id: selectedElection });
      setSuccess("Party added");
      setForm({ ...form, name: "", symbol: "" });
      load();
    } catch (e) { setError(e.response?.data?.message || "Failed"); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this party?")) return;
    try { await api.delete(`/parties/${id}`); setSuccess("Deleted"); load(); }
    catch (e) { setError(e.response?.data?.message || "Delete failed"); }
  };

  return (
    <AdminLayout title="Party management" subtitle="Manage political parties for each election">
      {/* Election selector */}
      <div className="card mb-6">
        <label className="label">Select election</label>
        <select className="input-field max-w-xs" value={selectedElection} onChange={e => { setSelectedElection(e.target.value); setForm(f => ({ ...f, election_id: e.target.value })); }}>
          <option value="">Choose an election</option>
          {elections.map(e => <option key={e._id} value={e._id}>{e.title}</option>)}
        </select>
      </div>

      {selectedElection && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="card">
              <h3 className="font-medium mb-4">Add party</h3>
              {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}
              {success && <div className="mb-4"><Alert type="success" message={success} /></div>}
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="label">Party name</label>
                  <input className="input-field" placeholder="e.g. People's Democratic Party"
                    value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Party symbol (emoji or short text)</label>
                  <input className="input-field" placeholder="🌿 or PDP"
                    value={form.symbol} onChange={e => setForm({ ...form, symbol: e.target.value })} required />
                </div>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? <span className="spinner" /> : "Add party"}
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--surface-3)" }}>
                <h3 className="font-medium">Parties ({parties.length})</h3>
              </div>
              {parties.length === 0 ? (
                <div className="p-10 text-center" style={{ color: "var(--ink-muted)" }}>No parties for this election</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--surface-3)" }}>
                      {["Symbol", "Name", "Actions"].map(h => (
                        <th key={h} className="text-left px-5 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parties.map(p => (
                      <tr key={p._id} className="table-row">
                        <td className="px-5 py-3 text-xl">{p.symbol}</td>
                        <td className="px-5 py-3 font-medium">{p.name}</td>
                        <td className="px-5 py-3">
                          <button onClick={() => handleDelete(p._id)} className="text-xs px-3 py-1 rounded-lg" style={{ background: "var(--danger-light)", color: "var(--danger)" }}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
