// FIX 3: HomePage now fetches published results independently from the active election.
// Previously the "View Results" button only worked if the active election had
// result_declared=true — but after an election ENDS it is no longer "active",
// so the button was always disabled.
// Fix: separate GET /api/results call to check for any declared elections.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../utils/api.js";

function Countdown({ endTime }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => {
      const diff = new Date(endTime) - new Date();
      if (diff <= 0) { setTime("Ended"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTime(`${h}h ${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);
  return <span className="mono text-lg font-medium" style={{ color: "var(--accent)" }}>{time}</span>;
}

export default function HomePage() {
  const [election, setElection] = useState(null);
  const [electionLoading, setElectionLoading] = useState(true);

  // FIX 3: Track published results separately
  const [hasPublishedResults, setHasPublishedResults] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(true);

  useEffect(() => {
    // FIX 5: Both requests run in parallel with individual loading states
    api.get("/elections/active")
      .then(r => setElection(r.data.data))
      .catch(() => {})
      .finally(() => setElectionLoading(false));

    // FIX 3: Fetch published results — public endpoint, no auth required
    api.get("/results")
      .then(r => setHasPublishedResults((r.data.data || []).length > 0))
      .catch(() => setHasPublishedResults(false))
      .finally(() => setResultsLoading(false));
  }, []);

  const statusBadge = (s) => {
    if (s === "ACTIVE") return <span className="badge-active"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />Live</span>;
    if (s === "UPCOMING") return <span className="badge-upcoming">Upcoming</span>;
    return <span className="badge-ended">Ended</span>;
  };

  const stillLoading = electionLoading || resultsLoading;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--surface)" }}>
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-5"
        style={{ borderBottom: "1px solid var(--surface-3)" }}>
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold"
            style={{ background: "var(--accent)" }}>B</div>
          <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 22 }}>BlockVote</span>
        </div>
        <span className="chain-badge">Sepolia Testnet</span>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="animate-fade-in" style={{ maxWidth: 680 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-8"
            style={{ background: "var(--accent-light)", color: "var(--accent)", border: "1px solid #bfdbfe" }}>
            🔗 Powered by Ethereum Blockchain
          </div>

          <h1 style={{
            fontFamily: "DM Serif Display, serif",
            fontSize: "clamp(40px, 7vw, 72px)",
            lineHeight: 1.1,
            fontWeight: 400,
            marginBottom: 24,
          }}>
            Secure. Transparent.<br />
            <span style={{ color: "var(--accent)" }}>Tamper-proof.</span>
          </h1>

          <p className="text-lg mb-12" style={{ color: "var(--ink-muted)", lineHeight: 1.7 }}>
            A blockchain-based voting platform that ensures every vote is recorded
            immutably on the Ethereum network with multi-factor identity verification.
          </p>

          {/* Election status card */}
          {/* FIX 5: show spinner while loading instead of nothing */}
          {stillLoading ? (
            <div className="card mx-auto mb-10 flex items-center justify-center gap-3 py-8"
              style={{ maxWidth: 440 }}>
              <span className="spinner" />
              <span className="text-sm" style={{ color: "var(--ink-muted)" }}>Loading election status…</span>
            </div>
          ) : (
            <div className="card mx-auto mb-10 text-left" style={{ maxWidth: 440 }}>
              {election ? (
                <>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium" style={{ color: "var(--ink-faint)" }}>CURRENT ELECTION</span>
                    {statusBadge(election.status)}
                  </div>
                  <div className="text-lg font-medium mb-1">{election.title}</div>
                  <div className="text-sm mb-4" style={{ color: "var(--ink-muted)" }}>
                    {election.state_id?.name}
                  </div>
                  {election.status === "ACTIVE" && (
                    <div className="flex items-center justify-between p-3 rounded-xl"
                      style={{ background: "var(--accent-light)" }}>
                      <span className="text-sm" style={{ color: "var(--ink-muted)" }}>Time remaining</span>
                      <Countdown endTime={election.end_time} />
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-4">
                  <div className="text-2xl mb-2">🗳</div>
                  <p className="text-sm" style={{ color: "var(--ink-muted)" }}>No active elections at the moment</p>
                  {/* FIX 3: even without an active election, show results if published */}
                  {hasPublishedResults && (
                    <p className="text-xs mt-2" style={{ color: "var(--success)" }}>
                      ✓ Election results have been published
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/admin/login" className="btn-primary px-8 py-3 text-base">
              Admin Login
            </Link>
            <Link to="/voter/login" className="btn-secondary px-8 py-3 text-base">
              Voter Login
            </Link>

            {/* FIX 3: Button enabled as soon as ANY election has result_declared=true,
                regardless of whether an election is currently active.
                Previously this only checked election?.result_declared which was always
                undefined because ended elections are not returned by /elections/active. */}
            {!resultsLoading && (
              hasPublishedResults ? (
                <Link to="/results" className="btn-secondary px-8 py-3 text-base"
                  style={{ borderColor: "var(--success)", color: "var(--success)" }}>
                  📊 View Results
                </Link>
              ) : (
                <button disabled className="btn-secondary px-8 py-3 text-base opacity-40 cursor-not-allowed"
                  title="Results will appear here after the admin publishes them">
                  📊 Results (not yet published)
                </button>
              )
            )}
          </div>
        </div>
      </main>

      {/* Features */}
      <section className="px-8 py-16" style={{ borderTop: "1px solid var(--surface-3)", background: "var(--surface-2)" }}>
        <div className="max-w-4xl mx-auto grid grid-cols-1 gap-6 sm:grid-cols-3">
          {[
            { icon: "🔐", title: "Multi-factor auth", desc: "Password + OTP email + facial recognition for every login." },
            { icon: "⛓", title: "Immutable votes", desc: "Every vote is written to the Ethereum blockchain — unalterable." },
            { icon: "🧮", title: "Transparent results", desc: "Vote tallies computed directly from on-chain data. No black box." },
          ].map((f) => (
            <div key={f.title} className="card">
              <div className="text-2xl mb-3">{f.icon}</div>
              <div className="font-medium mb-1">{f.title}</div>
              <div className="text-sm" style={{ color: "var(--ink-muted)", lineHeight: 1.6 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <footer className="text-center py-6 text-xs" style={{ color: "var(--ink-faint)", borderTop: "1px solid var(--surface-3)" }}>
        BlockVote — Blockchain Voting System &nbsp;·&nbsp; Sepolia Testnet
      </footer>
    </div>
  );
}
