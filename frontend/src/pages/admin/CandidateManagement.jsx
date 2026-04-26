import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import Alert from "../../components/common/Alert.jsx";
import { addCandidateOnChain } from "../../utils/blockchain.js";
import api from "../../utils/api.js";

export default function CandidateManagement() {
  const [candidates, setCandidates] = useState([]);
  const [elections, setElections] = useState([]);
  const [constituencies, setConstituencies] = useState([]);
  const [parties, setParties] = useState([]);
  const [selectedElection, setSelectedElection] = useState("");
  const [filterConstituency, setFilterConstituency] = useState("");
  const [form, setForm] = useState({ name: "", constituency_id: "", party_id: "", wallet_address: "" });
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [chainLoading, setChainLoading] = useState(null);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");

  const load = () => {
    if (!selectedElection) return;
    const q = new URLSearchParams({ election_id: selectedElection, ...(filterConstituency && { constituency_id: filterConstituency }) });
    api.get(`/candidates?${q}`).then(r => setCandidates(r.data.data || []));
  };

  useEffect(() => { api.get("/elections").then(r => setElections(r.data.data || [])); }, []);
  useEffect(() => {
    if (!selectedElection) return;
    const el = elections.find(e => e._id === selectedElection);
    if (el) {
      api.get(`/constituencies?state_id=${el.state_id?._id || el.state_id}`).then(r => setConstituencies(r.data.data || []));
      api.get(`/parties?election_id=${selectedElection}`).then(r => setParties(r.data.data || []));
    }
    load();
  }, [selectedElection]);
  useEffect(() => { load(); }, [filterConstituency]);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError(""); setSuccess("");
    try {
      await api.post("/candidates", { ...form, election_id: selectedElection });
      setSuccess("Candidate added to database");
      setForm({ name: "", constituency_id: "", party_id: "", wallet_address: "" });
      setShowForm(false); load();
    } catch (e) { setError(e.response?.data?.message || "Failed"); }
    finally { setLoading(false); }
  };

  const deployCandidate = async (candidate) => {
    const election = elections.find(e => e._id === selectedElection);
    if (!election?.on_chain_id) return setError("Deploy the election to blockchain first");
    setChainLoading(candidate._id); setError("");
    try {
      const party = parties.find(p => p._id === (candidate.party_id?._id || candidate.party_id));
      const { onChainId } = await addCandidateOnChain(
        election.on_chain_id, candidate.name, party?.name || "Independent", 1
      );
      await api.patch(`/candidates/${candidate._id}/set-onchain`, { on_chain_id: onChainId });
      setSuccess(`Candidate ${candidate.name} deployed on-chain (ID: ${onChainId})`);
      load();
    } catch (e) { setError(e.message || "Blockchain failed"); }
    finally { setChainLoading(null); }
  };

  return (
    <AdminLayout title="Candidate management" subtitle="Register candidates for each constituency">
      {/* Election selector */}
      <div className="flex flex-wrap items-end gap-4 mb-6">
        <div>
          <label className="label">Election</label>
          <select className="input-field w-64" value={selectedElection} onChange={e => { setSelectedElection(e.target.value); setFilterConstituency(""); }}>
            <option value="">Choose election</option>
            {elections.map(e => <option key={e._id} value={e._id}>{e.title}</option>)}
          </select>
        </div>
        {selectedElection && (
          <div>
            <label className="label">Filter by constituency</label>
            <select className="input-field w-52" value={filterConstituency} onChange={e => setFilterConstituency(e.target.value)}>
              <option value="">All constituencies</option>
              {constituencies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
        )}
        {selectedElection && (
          <button className="btn-primary" onClick={() => { setShowForm(!showForm); setError(""); }}>
            {showForm ? "✕ Cancel" : "+ Add candidate"}
          </button>
        )}
      </div>

      {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}
      {success && <div className="mb-4"><Alert type="success" message={success} /></div>}

      {showForm && (
        <div className="card mb-6">
          <h3 className="font-medium mb-4">New candidate</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Full name</label>
              <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Candidate Full Name" required />
            </div>
            <div>
              <label className="label">Constituency</label>
              <select className="input-field" value={form.constituency_id} onChange={e => setForm({ ...form, constituency_id: e.target.value })} required>
                <option value="">Select</option>
                {constituencies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Party</label>
              <select className="input-field" value={form.party_id} onChange={e => setForm({ ...form, party_id: e.target.value })} required>
                <option value="">Select party</option>
                {parties.map(p => <option key={p._id} value={p._id}>{p.symbol} {p.name}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Wallet address (optional)</label>
              <input className="input-field mono" value={form.wallet_address} onChange={e => setForm({ ...form, wallet_address: e.target.value })} placeholder="0x..." />
            </div>
            <div className="col-span-2">
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? <span className="spinner" /> : "Add candidate"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedElection && (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--surface-3)" }}>
                {["Candidate", "Constituency", "Party", "On-chain", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {candidates.map(c => (
                <tr key={c._id} className="table-row">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3" style={{ color: "var(--ink-muted)" }}>{c.constituency_id?.name}</td>
                  <td className="px-4 py-3">{c.party_id?.symbol} {c.party_id?.name}</td>
                  <td className="px-4 py-3">
                    {c.on_chain_id
                      ? <span className="chain-badge">ID: {c.on_chain_id}</span>
                      : <span className="text-xs" style={{ color: "var(--ink-faint)" }}>Not deployed</span>
                    }
                  </td>
                  <td className="px-4 py-3">
                    {!c.on_chain_id && (
                      <button onClick={() => deployCandidate(c)} disabled={chainLoading === c._id}
                        className="text-xs px-3 py-1 rounded-lg" style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
                        {chainLoading === c._id ? <span className="spinner" /> : "⛓ Deploy"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {candidates.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center" style={{ color: "var(--ink-muted)" }}>No candidates yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
