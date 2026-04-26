import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import Alert from "../../components/common/Alert.jsx";
import api from "../../utils/api.js";

export default function StateManagement() {
  const [states, setStates] = useState([]);
  const [form, setForm] = useState({ name: "", total_constituencies: "", majority_mark: "" });
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = () => api.get("/states").then(r => setStates(r.data.data || [])).catch(() => {});

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(""); setSuccess("");
    try {
      if (editing) {
        await api.put(`/states/${editing}`, form);
        setSuccess("State updated");
      } else {
        await api.post("/states", form);
        setSuccess("State created");
      }
      setForm({ name: "", total_constituencies: "", majority_mark: "" });
      setEditing(null);
      load();
    } catch (e) {
      setError(e.response?.data?.message || "Failed");
    } finally { setLoading(false); }
  };

  const handleEdit = (s) => {
    setEditing(s._id);
    setForm({ name: s.name, total_constituencies: s.total_constituencies, majority_mark: s.majority_mark });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this state?")) return;
    try {
      await api.delete(`/states/${id}`);
      setSuccess("State deleted");
      load();
    } catch (e) {
      setError(e.response?.data?.message || "Delete failed");
    }
  };

  return (
    <AdminLayout title="State management" subtitle="Create and manage states">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Form */}
        <div className="lg:col-span-1">
          <div className="card">
            <h3 className="font-medium mb-4">{editing ? "Edit state" : "Add new state"}</h3>
            {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}
            {success && <div className="mb-4"><Alert type="success" message={success} /></div>}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="label">State name</label>
                <input className="input-field" placeholder="e.g. Tamil Nadu"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">Total constituencies</label>
                <input className="input-field" type="number" min="1" placeholder="234"
                  value={form.total_constituencies} onChange={e => setForm({ ...form, total_constituencies: e.target.value })} required />
              </div>
              <div>
                <label className="label">Majority mark (seats)</label>
                <input className="input-field" type="number" min="1" placeholder="118"
                  value={form.majority_mark} onChange={e => setForm({ ...form, majority_mark: e.target.value })} required />
              </div>
              <div className="flex gap-3">
                {editing && (
                  <button type="button" className="btn-secondary flex-1" onClick={() => { setEditing(null); setForm({ name: "", total_constituencies: "", majority_mark: "" }); }}>
                    Cancel
                  </button>
                )}
                <button type="submit" className="btn-primary flex-1" disabled={loading}>
                  {loading ? <span className="spinner" /> : editing ? "Update" : "Create state"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Table */}
        <div className="lg:col-span-2">
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--surface-3)" }}>
              <h3 className="font-medium">All states ({states.length})</h3>
            </div>
            {states.length === 0 ? (
              <div className="p-10 text-center" style={{ color: "var(--ink-muted)" }}>No states yet</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--surface-3)" }}>
                    {["State", "Constituencies", "Majority", "Actions"].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {states.map(s => (
                    <tr key={s._id} className="table-row">
                      <td className="px-5 py-3 font-medium">{s.name}</td>
                      <td className="px-5 py-3" style={{ color: "var(--ink-muted)" }}>{s.total_constituencies}</td>
                      <td className="px-5 py-3" style={{ color: "var(--ink-muted)" }}>{s.majority_mark}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => handleEdit(s)} className="text-xs px-3 py-1 rounded-lg" style={{ background: "var(--accent-light)", color: "var(--accent)" }}>Edit</button>
                          <button onClick={() => handleDelete(s._id)} className="text-xs px-3 py-1 rounded-lg" style={{ background: "var(--danger-light)", color: "var(--danger)" }}>Delete</button>
                        </div>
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
