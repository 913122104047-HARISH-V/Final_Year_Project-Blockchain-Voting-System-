import Alert from "../../components/common/Alert.jsx";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import api from "../../utils/api.js";
import { getCandidatesFromChain } from "../../utils/blockchain.js";

export default function ResultsPage() {
  const [elections, setElections] = useState([]);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState(null);
  const [chainData, setChainData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/results")
      .then((r) => {
        setElections(r.data.data || []);
        if (r.data.data?.length > 0) setSelected(r.data.data[0]._id);
      })
      .catch(() => setError("Failed to load results"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setResults(null);
    setChainData([]);
    api.get(`/results/${selected}`)
      .then(async (r) => {
        setResults(r.data.data);
        // Fetch vote counts from blockchain
        const el = r.data.data.election;
        if (el.on_chain_id) {
          try {
            const chain = await getCandidatesFromChain(el.on_chain_id);
            setChainData(chain);
          } catch {}
        }
      })
      .catch(() => setError("Failed to load election results"));
  }, [selected]);

  // Merge chain vote counts into constituency data
  const enrichedConstituencies = results?.constituencies?.map((group) => ({
    ...group,
    candidates: group.candidates.map((c) => {
      const chainC = chainData.find((cc) => cc.onChainId === c.on_chain_id);
      return { ...c, voteCount: chainC?.voteCount ?? c.voteCount ?? 0 };
    }).sort((a, b) => b.voteCount - a.voteCount),
  }));

  const chartData = enrichedConstituencies?.map((g) => ({
    name: g.constituency.name,
    winner: g.candidates[0]?.name || "—",
    votes: g.candidates[0]?.voteCount || 0,
    party: g.candidates[0]?.party_id?.name || "—",
  })) || [];

  const COLORS = ["#1a56db", "#057a55", "#b45309", "#9333ea", "#c81e1e", "#0891b2"];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--surface-2)" }}>
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-5"
        style={{ background: "var(--surface)", borderBottom: "1px solid var(--surface-3)" }}>
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ background: "var(--accent)" }}>B</div>
            <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 20 }}>BlockVote</span>
          </Link>
        </div>
        <span className="chain-badge">Election Results</span>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="page-header">
          <h1>Election Results</h1>
          <p>Votes tallied from the Ethereum blockchain — verifiable and immutable</p>
        </div>

        {error && (
          <div className="mb-6">
            <Alert type="danger" message={error} onClose={() => setError("")} />
          </div>
        )}

        {elections.length === 0 ? (
          <div className="card text-center py-20">
            <div className="text-4xl mb-4">📊</div>
            <h2 className="text-xl mb-2" style={{ fontFamily: "DM Serif Display, serif" }}>No results yet</h2>
            <p style={{ color: "var(--ink-muted)" }}>Results will appear here once an election ends and results are declared.</p>
            <Link to="/" className="btn-primary mt-6 inline-block">← Back to Home</Link>
          </div>
        ) : (
          <>
            {/* Election selector */}
            {elections.length > 1 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {elections.map((e) => (
                  <button key={e._id}
                    onClick={() => setSelected(e._id)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all`}
                    style={{
                      background: selected === e._id ? "var(--accent)" : "var(--surface)",
                      color: selected === e._id ? "white" : "var(--ink)",
                      border: `1px solid ${selected === e._id ? "var(--accent)" : "var(--surface-3)"}`,
                    }}>
                    {e.title}
                  </button>
                ))}
              </div>
            )}

            {!results ? (
              <div className="flex justify-center py-20"><span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} /></div>
            ) : (
              <div className="animate-fade-in">
                {/* Summary */}
                <div className="card mb-8">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="text-xs font-medium mb-1" style={{ color: "var(--ink-faint)" }}>ELECTION</div>
                      <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 26 }}>{results.election.title}</h2>
                      <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>{results.election.state_id?.name}</p>
                    </div>
                    <span className="badge-ended">Ended</span>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="stat-card">
                      <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>Total votes cast</div>
                      <div className="text-2xl font-semibold">{results.totalVotes}</div>
                    </div>
                    <div className="stat-card">
                      <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>Constituencies</div>
                      <div className="text-2xl font-semibold">{enrichedConstituencies?.length || 0}</div>
                    </div>
                    <div className="stat-card">
                      <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>Majority mark</div>
                      <div className="text-2xl font-semibold">{results.majority_mark || "—"}</div>
                    </div>
                  </div>
                </div>

                {/* Bar chart */}
                {chartData.length > 0 && (
                  <div className="card mb-8">
                    <h3 className="font-medium mb-6" style={{ fontFamily: "DM Serif Display, serif", fontSize: 20 }}>
                      Votes by constituency
                    </h3>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={chartData} margin={{ left: -10 }}>
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip
                          formatter={(v, n, p) => [v + " votes", p.payload.winner]}
                          labelFormatter={(l) => `Constituency: ${l}`}
                        />
                        <Bar dataKey="votes" radius={[6, 6, 0, 0]}>
                          {chartData.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Constituency-wise results */}
                <h3 className="font-medium mb-4" style={{ fontFamily: "DM Serif Display, serif", fontSize: 20 }}>
                  Constituency-wise results
                </h3>
                <div className="flex flex-col gap-4 mb-8">
                  {enrichedConstituencies?.map((group, gi) => {
                    const winner = group.candidates[0];
                    const totalVotes = group.candidates.reduce((s, c) => s + c.voteCount, 0);
                    return (
                      <div key={gi} className="card">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-semibold">{group.constituency.name}</h4>
                          {winner && (
                            <span className="badge-active">🏆 {winner.party_id?.name || "Independent"}</span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          {group.candidates.map((c, ci) => {
                            const pct = totalVotes > 0 ? Math.round((c.voteCount / totalVotes) * 100) : 0;
                            const isWinner = ci === 0 && c.voteCount > 0;
                            return (
                              <div key={c._id}>
                                <div className="flex items-center justify-between mb-1">
                                  <div className="flex items-center gap-2">
                                    {isWinner && <span className="text-sm">🏆</span>}
                                    <span className="text-sm font-medium">{c.name}</span>
                                    <span className="text-xs" style={{ color: "var(--ink-faint)" }}>
                                      {c.party_id?.name}
                                    </span>
                                  </div>
                                  <div className="text-sm font-medium">{c.voteCount} <span style={{ color: "var(--ink-faint)", fontWeight: 400 }}>({pct}%)</span></div>
                                </div>
                                <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--surface-3)" }}>
                                  <div className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${pct}%`,
                                      background: isWinner ? "var(--accent)" : "var(--surface-3)",
                                    }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {totalVotes > 0 && (
                          <div className="text-xs mt-3" style={{ color: "var(--ink-faint)" }}>
                            Total votes: {totalVotes}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Etherscan note */}
                <div className="p-4 rounded-xl text-sm text-center"
                  style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
                  All vote data is sourced from the Ethereum Sepolia blockchain.
                  You can verify any transaction on{" "}
                  <a href="https://sepolia.etherscan.io" target="_blank" rel="noopener noreferrer"
                    className="underline">Sepolia Etherscan ↗</a>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
