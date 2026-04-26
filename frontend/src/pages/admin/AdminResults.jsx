import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import { getCandidatesFromChain } from "../../utils/blockchain.js";
import api from "../../utils/api.js";

const COLORS = ["#1a56db", "#057a55", "#b45309", "#c81e1e", "#7c3aed", "#0369a1"];

export default function AdminResults() {
  const [elections, setElections] = useState([]);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState(null);
  const [chainData, setChainData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/elections?status=ENDED").then(r => setElections(r.data.data || []));
  }, []);

  const loadResults = async (election) => {
    setSelected(election); setLoading(true); setResults(null); setChainData([]);
    try {
      const r = await api.get(`/results/${election._id}`);
      setResults(r.data.data);
      if (election.on_chain_id) {
        const data = await getCandidatesFromChain(election.on_chain_id);
        setChainData(data);
      }
    } catch (e) {
      if (e.response?.status === 403) setResults({ error: "Results not declared yet" });
    } finally { setLoading(false); }
  };

  // Merge chain vote counts into DB candidates
  const enrichedConstituencies = results?.constituencies?.map(group => ({
    ...group,
    candidates: group.candidates.map(c => ({
      ...c,
      voteCount: chainData.find(cd => cd.onChainId === c.on_chain_id)?.voteCount ?? 0,
    })),
  })) || [];

  // Determine winners
  const withWinners = enrichedConstituencies.map(group => {
    const sorted = [...group.candidates].sort((a, b) => b.voteCount - a.voteCount);
    return { ...group, candidates: sorted, winner: sorted[0] };
  });

  // Party seat tally
  const partySeatMap = {};
  withWinners.forEach(g => {
    if (g.winner) {
      const pid = g.winner.party_id?._id || g.winner.party_id;
      const pname = g.winner.party_id?.name || "Unknown";
      partySeatMap[pid] = { name: pname, symbol: g.winner.party_id?.symbol, seats: (partySeatMap[pid]?.seats || 0) + 1 };
    }
  });
  const partyChart = Object.values(partySeatMap).sort((a, b) => b.seats - a.seats);
  const majority = results?.majority_mark;

  return (
    <AdminLayout title="Results" subtitle="Election results and analytics">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <h3 className="font-medium mb-3 text-sm">Ended elections</h3>
          <div className="flex flex-col gap-2">
            {elections.map(e => (
              <button key={e._id} onClick={() => loadResults(e)}
                className="text-left p-3 rounded-xl text-sm transition-all hover:shadow-md"
                style={{
                  background: selected?._id === e._id ? "var(--accent-light)" : "var(--surface)",
                  border: selected?._id === e._id ? "1.5px solid var(--accent)" : "1px solid var(--surface-3)",
                  color: selected?._id === e._id ? "var(--accent)" : "var(--ink)",
                }}>
                <div className="font-medium">{e.title}</div>
                <div className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>
                  {e.result_declared ? "✓ Results declared" : "Results pending"}
                </div>
              </button>
            ))}
            {elections.length === 0 && <p className="text-sm" style={{ color: "var(--ink-muted)" }}>No ended elections</p>}
          </div>
        </div>

        {/* Results panel */}
        <div className="lg:col-span-3">
          {!selected && (
            <div className="card flex items-center justify-center h-64" style={{ color: "var(--ink-muted)" }}>
              <div className="text-center"><div className="text-3xl mb-3">📊</div><p className="text-sm">Select an election to view results</p></div>
            </div>
          )}

          {loading && (
            <div className="card flex items-center justify-center h-64">
              <span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
            </div>
          )}

          {results?.error && (
            <div className="card flex items-center justify-center h-40" style={{ color: "var(--ink-muted)" }}>
              <p>{results.error}</p>
            </div>
          )}

          {results && !results.error && !loading && (
            <div className="flex flex-col gap-6">
              {/* Party chart */}
              {partyChart.length > 0 && (
                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium">Party-wise seat tally</h3>
                    {majority && <span className="text-xs px-2 py-1 rounded-full" style={{ background: "var(--warning-light)", color: "var(--warning)" }}>Majority: {majority} seats</span>}
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={partyChart} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="seats" radius={[4, 4, 0, 0]}>
                        {partyChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap gap-3 mt-3">
                    {partyChart.map((p, i) => (
                      <div key={p.name} className="flex items-center gap-1.5 text-xs">
                        <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span>{p.symbol} {p.name} — <strong>{p.seats}</strong> seats
                          {p.seats >= majority && <span className="ml-1" style={{ color: "var(--success)" }}>✓ Majority</span>}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Constituency-wise winners */}
              <div className="card">
                <h3 className="font-medium mb-4">Constituency results</h3>
                <div className="flex flex-col gap-4">
                  {withWinners.map(group => (
                    <div key={group.constituency._id} className="p-4 rounded-xl" style={{ background: "var(--surface-2)" }}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="font-medium text-sm">{group.constituency.name}</div>
                        {group.winner && (
                          <span className="text-xs px-2 py-1 rounded-full" style={{ background: "var(--success-light)", color: "var(--success)" }}>
                            Winner: {group.winner.party_id?.symbol} {group.winner.name}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col gap-2">
                        {group.candidates.map((c, i) => {
                          const total = group.candidates.reduce((s, x) => s + x.voteCount, 0) || 1;
                          const pct = Math.round((c.voteCount / total) * 100);
                          return (
                            <div key={c._id}>
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="flex items-center gap-1">
                                  {i === 0 && "🥇"} {c.party_id?.symbol} {c.name} <span style={{ color: "var(--ink-muted)" }}>({c.party_id?.name})</span>
                                </span>
                                <span className="mono font-medium">{c.voteCount} votes ({pct}%)</span>
                              </div>
                              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface-3)" }}>
                                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: i === 0 ? "var(--success)" : "var(--ink-faint)" }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {withWinners.length === 0 && <p className="text-sm" style={{ color: "var(--ink-muted)" }}>No constituency data</p>}
                </div>
              </div>

              <div className="text-xs text-right" style={{ color: "var(--ink-faint)" }}>
                Vote counts fetched from Ethereum blockchain · Total votes cast: {results.totalVotes}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
