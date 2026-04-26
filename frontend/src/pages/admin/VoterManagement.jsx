import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import FaceCapture from "../../components/common/FaceCapture.jsx";
import Alert from "../../components/common/Alert.jsx";
import api from "../../utils/api.js";

export default function VoterManagement() {
  const [voters, setVoters] = useState([]);
  const [constituencies, setConstituencies] = useState([]);
  const [states, setStates] = useState([]);
  const [selectedState, setSelectedState] = useState("");
  const [filterConstituency, setFilterConstituency] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [faceImage, setFaceImage] = useState(null);
  const [formStep, setFormStep] = useState(1);
  const [form, setForm] = useState({ name: "", dob: "", gender: "", aadhaar_number: "", email: "", mobile: "", constituency_id: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");

  const load = () => {
    const q = new URLSearchParams({ page, limit: 15, ...(filterConstituency && { constituency_id: filterConstituency }) });
    api.get(`/voters?${q}`).then(r => { setVoters(r.data.data || []); setPages(r.data.pages || 1); });
  };

  useEffect(() => {
    api.get("/states").then(r => setStates(r.data.data || []));
  }, []);
  useEffect(() => {
    if (selectedState) api.get(`/constituencies?state_id=${selectedState}`).then(r => setConstituencies(r.data.data || []));
    else setConstituencies([]);
  }, [selectedState]);
  useEffect(() => { load(); }, [page, filterConstituency]);

  const handleSubmit = async () => {
    if (!faceImage) return setError("Face photo is required");
    setLoading(true); setError(""); setSuccess("");
    try {
      await api.post("/voters", { ...form, faceImage });
      setSuccess("Voter registered successfully");
      setShowForm(false); setForm({ name: "", dob: "", gender: "", aadhaar_number: "", email: "", mobile: "", constituency_id: "" });
      setFaceImage(null); setFormStep(1);
      load();
    } catch (e) { setError(e.response?.data?.message || "Failed"); }
    finally { setLoading(false); }
  };

  const handleApprove = async (id) => {
    try { await api.patch(`/voters/${id}/status`, { voter_status: "verified" }); setSuccess("Voter verified"); load(); }
    catch (e) { setError(e.response?.data?.message || "Failed"); }
  };

  const f = (k, v) => setForm(p => ({ ...p, [k]: v }));

  return (
    <AdminLayout title="Voter management" subtitle="Register and manage voters">
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-3">
          <select className="input-field w-48" value={selectedState} onChange={e => { setSelectedState(e.target.value); setFilterConstituency(""); }}>
            <option value="">All states</option>
            {states.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select className="input-field w-52" value={filterConstituency} onChange={e => setFilterConstituency(e.target.value)} disabled={!selectedState}>
            <option value="">All constituencies</option>
            {constituencies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <button className="btn-primary" onClick={() => { setShowForm(true); setError(""); setSuccess(""); }}>
          + Add voter
        </button>
      </div>

      {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}
      {success && <div className="mb-4"><Alert type="success" message={success} /></div>}

      {/* Add voter modal */}
      {showForm && (
        <div className="card mb-6" style={{ border: "1px solid var(--accent)", background: "var(--accent-light)" }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Register new voter</h3>
            <button onClick={() => { setShowForm(false); setFormStep(1); }} className="text-sm" style={{ color: "var(--ink-muted)" }}>✕ Close</button>
          </div>
          {formStep === 1 && (
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">Full name</label><input className="input-field bg-white" value={form.name} onChange={e => f("name", e.target.value)} placeholder="Voter Name" /></div>
              <div><label className="label">Date of birth</label><input className="input-field bg-white" type="date" value={form.dob} onChange={e => f("dob", e.target.value)} /></div>
              <div>
                <label className="label">Gender</label>
                <select className="input-field bg-white" value={form.gender} onChange={e => f("gender", e.target.value)}>
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div><label className="label">Aadhaar number</label><input className="input-field bg-white" value={form.aadhaar_number} onChange={e => f("aadhaar_number", e.target.value)} placeholder="12 digits" /></div>
              <div><label className="label">Email</label><input className="input-field bg-white" type="email" value={form.email} onChange={e => f("email", e.target.value)} /></div>
              <div><label className="label">Mobile</label><input className="input-field bg-white" value={form.mobile} onChange={e => f("mobile", e.target.value)} placeholder="+91XXXXXXXXXX" /></div>
              <div>
                <label className="label">State</label>
                <select className="input-field bg-white" value={selectedState} onChange={e => { setSelectedState(e.target.value); f("constituency_id", ""); }}>
                  <option value="">Select state</option>
                  {states.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Constituency</label>
                <select className="input-field bg-white" value={form.constituency_id} onChange={e => f("constituency_id", e.target.value)} disabled={!selectedState}>
                  <option value="">Select constituency</option>
                  {constituencies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <button className="btn-primary" onClick={() => {
                  if (!form.name || !form.dob || !form.gender || !form.aadhaar_number || !form.email || !form.mobile || !form.constituency_id)
                    return setError("All fields required");
                  setError(""); setFormStep(2);
                }}>Next: Capture face →</button>
              </div>
            </div>
          )}
          {formStep === 2 && (
            <div className="flex flex-col gap-4 items-center">
              <FaceCapture onCapture={setFaceImage} onRetake={() => setFaceImage(null)} captured={faceImage} />
              <div className="flex gap-3">
                <button className="btn-secondary" onClick={() => setFormStep(1)}>← Back</button>
                <button className="btn-primary" onClick={handleSubmit} disabled={loading || !faceImage}>
                  {loading
                    ? <span className="flex items-center gap-2"><span className="spinner" />Processing face & saving…</span>
                    : "Register voter"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Voters table */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--surface-3)" }}>
              {["Name", "Aadhaar", "Constituency", "Status", "KYC", "Actions"].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {voters.map(v => (
              <tr key={v._id} className="table-row">
                <td className="px-4 py-3 font-medium">{v.name}</td>
                <td className="px-4 py-3 mono text-xs" style={{ color: "var(--ink-muted)" }}>{v.aadhaar_number}</td>
                <td className="px-4 py-3" style={{ color: "var(--ink-muted)" }}>{v.constituency_id?.name}</td>
                <td className="px-4 py-3">
                  <span className={v.voter_status === "verified" ? "badge-active" : v.voter_status === "pending" ? "badge-upcoming" : "badge-ended"}>
                    {v.voter_status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span style={{ color: v.hasCompletedKYC ? "var(--success)" : "var(--ink-faint)" }}>
                    {v.hasCompletedKYC ? "✓ Done" : "Pending"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {v.voter_status !== "verified" && (
                    <button onClick={() => handleApprove(v._id)} className="text-xs px-3 py-1 rounded-lg" style={{ background: "var(--success-light)", color: "var(--success)" }}>
                      Verify
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {voters.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center" style={{ color: "var(--ink-muted)" }}>No voters found</td></tr>
            )}
          </tbody>
        </table>
        {pages > 1 && (
          <div className="flex items-center justify-center gap-3 p-4" style={{ borderTop: "1px solid var(--surface-3)" }}>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary px-3 py-1.5 text-xs">← Prev</button>
            <span className="text-sm" style={{ color: "var(--ink-muted)" }}>Page {page} of {pages}</span>
            <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="btn-secondary px-3 py-1.5 text-xs">Next →</button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
