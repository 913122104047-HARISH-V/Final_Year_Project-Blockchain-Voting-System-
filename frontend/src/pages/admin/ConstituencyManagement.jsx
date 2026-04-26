import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import Alert from "../../components/common/Alert.jsx";
import api from "../../utils/api.js";

export default function ConstituencyManagement() {
  const [constituencies, setConstituencies] = useState([]);
  const [states, setStates] = useState([]);
  const [form, setForm] = useState({ state_id: "", name: "", total_voters: "" });
  const [filterState, setFilterState] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");

  const load = () => {
    api.get("/states").then(r => setStates(r.data.data || []));
    const q = filterState ? `?state_id=${filterState}` : "";
    api.get(`/constituencies${q}`).then(r => setConstituencies(r.data.data || []));
  };
  useEffect(() => { load(); }, [filterState]);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError(""); setSuccess("");
    try {
      await api.post("/constituencies", form);
      setSuccess("Constituency created");
      setForm({ ...form, name: "", total_voters: "" });
      load();
    } catch (e) { setError(e.response?.data?.message || "Failed"); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this constituency?")) return;
    try { await api.delete(`/constituencies/${id}`); setSuccess("Deleted"); load(); }
    catch (e) { setError(e.response?.data?.message || "Delete failed"); }
  };

  return (
    <AdminLayout title="Constituency management" subtitle="Manage constituencies under each state">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <div className="card">
            <h3 className="font-medium mb-4">Add constituency</h3>
            {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}
            {success && <div className="mb-4"><Alert type="success" message={success} /></div>}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="label">State</label>
                <select className="input-field" value={form.state_id} onChange={e => setForm({ ...form, state_id: e.target.value })} required>
                  <option value="">Select state</option>
                  {states.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Constituency name</label>
                <input className="input-field" placeholder="e.g. Chennai Central"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">Total voters (approx.)</label>
                <input className="input-field" type="number" min="0" placeholder="150000"
                  value={form.total_voters} onChange={e => setForm({ ...form, total_voters: e.target.value })} />
              </div>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : "Add constituency"}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <select className="input-field w-52" value={filterState} onChange={e => setFilterState(e.target.value)}>
              <option value="">All states</option>
              {states.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
            <span className="text-sm" style={{ color: "var(--ink-muted)" }}>{constituencies.length} results</span>
          </div>
          <div className="card p-0 overflow-hidden">
            {constituencies.length === 0 ? (
              <div className="p-10 text-center" style={{ color: "var(--ink-muted)" }}>No constituencies found</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--surface-3)" }}>
                    {["Constituency", "State", "Voters", "Actions"].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {constituencies.map(c => (
                    <tr key={c._id} className="table-row">
                      <td className="px-5 py-3 font-medium">{c.name}</td>
                      <td className="px-5 py-3" style={{ color: "var(--ink-muted)" }}>{c.state_id?.name}</td>
                      <td className="px-5 py-3" style={{ color: "var(--ink-muted)" }}>{c.total_voters?.toLocaleString()}</td>
                      <td className="px-5 py-3">
                        <button onClick={() => handleDelete(c._id)} className="text-xs px-3 py-1 rounded-lg" style={{ background: "var(--danger-light)", color: "var(--danger)" }}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
