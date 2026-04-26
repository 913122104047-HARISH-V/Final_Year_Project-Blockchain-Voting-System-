import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout.jsx";
import Alert from "../../components/common/Alert.jsx";
import { endElectionOnChain } from "../../utils/blockchain.js";
import api from "../../utils/api.js";

function Countdown({ target }) {
  const [diff, setDiff] = useState(0);
  useEffect(() => {
    const tick = () => setDiff(new Date(target) - new Date());
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, [target]);
  if (diff <= 0) return <span style={{ color: "var(--danger)" }}>Ended</span>;
  const h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
  return <span className="mono text-xl font-medium" style={{ color: "var(--accent)" }}>{h}h {m}m {s}s</span>;
}

export default function ElectionControl() {
  const [elections, setElections] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("");
  const [error, setError] = useState("");
  const [errorHint, setErrorHint] = useState("");
  const [success, setSuccess] = useState("");

  const setErr = (msg, hint = "") => { setError(msg); setErrorHint(hint); };
  const clearMessages = () => { setError(""); setErrorHint(""); setSuccess(""); };

  const load = () => api.get("/elections").then(r => {
    const list = r.data.data || [];
    setElections(list);
    // Re-select the same election with fresh data so status updates immediately
    if (selected) setSelected(list.find(e => e._id === selected._id) || null);
  }).catch(() => {});

  useEffect(() => { load(); }, []);

  const handleEnd = async () => {
    if (!confirm(`End election "${selected.title}"? This cannot be undone.`)) return;
    setLoading(true); setLoadingLabel("Ending election…"); clearMessages();

    let chainAlreadyEnded = false;

    // STEP 1: Try to end on blockchain.
    // FIX: If the chain reverts with "Election already ended", it means the first
    // click already ended it on-chain but the DB didn't update. We catch that
    // specific revert and continue to the DB sync step instead of stopping.
    if (selected.on_chain_id) {
      try {
        setLoadingLabel("Sending transaction to blockchain…");
        await endElectionOnChain(selected.on_chain_id);
      } catch (chainErr) {
        const reason = chainErr?.reason || chainErr?.message || "";
        if (
          reason.includes("Election already ended") ||
          reason.includes("already ended") ||
          reason.includes("CALL_EXCEPTION")
        ) {
          // Chain is already ended — not an error, just out of sync
          chainAlreadyEnded = true;
        } else {
          // Genuine chain error (gas, network, etc.) — stop here
          setErr(
            "Blockchain transaction failed: " + reason,
            "Check your MetaMask is connected to Sepolia and has enough test ETH."
          );
          setLoading(false); setLoadingLabel("");
          return;
        }
      }
    }

    // STEP 2: Always sync the database regardless of chain state.
    // The backend end handler is now idempotent — it returns success even if
    // already ended, so this will always update the UI correctly.
    try {
      setLoadingLabel("Updating database…");
      const r = await api.post(`/elections/${selected._id}/end`);
      if (r.data.alreadyEnded || chainAlreadyEnded) {
        setSuccess(
          "Election is now marked as ended. " +
          "The blockchain had already recorded the end — your database is now in sync."
        );
      } else {
        setSuccess("Election ended successfully. You can now declare results.");
      }
      load();
    } catch (dbErr) {
      setErr(
        dbErr.response?.data?.message || "Database update failed.",
        "The blockchain was updated but the database was not. " +
        "Try clicking 'End Election' once more — the button will force-sync the database."
      );
    } finally {
      setLoading(false); setLoadingLabel("");
    }
  };

  const handleDeclare = async () => {
    if (!confirm("Declare results for this election? This will make results visible to all voters.")) return;
    setLoading(true); setLoadingLabel("Publishing results…"); clearMessages();
    try {
      await api.post(`/elections/${selected._id}/declare-result`);
      setSuccess("Results declared! Voters can now view the results on the home page.");
      load();
    } catch (e) {
      setErr(
        e.response?.data?.message || "Failed to declare results.",
        e.response?.data?.hint || ""
      );
    } finally { setLoading(false); setLoadingLabel(""); }
  };

  const statusBadge = (s) => {
    if (s === "ACTIVE") return <span className="badge-active"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />Live</span>;
    if (s === "UPCOMING") return <span className="badge-upcoming">Upcoming</span>;
    return <span className="badge-ended">Ended</span>;
  };

  return (
    <AdminLayout title="Election control" subtitle="Monitor and control election lifecycle">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Election list */}
        <div className="lg:col-span-1">
          <h3 className="font-medium mb-4">All elections</h3>
          <div className="flex flex-col gap-2">
            {elections.map(e => (
              <button key={e._id} onClick={() => { setSelected(e); clearMessages(); }}
                className="card text-left transition-all hover:shadow-md"
                style={{ border: selected?._id === e._id ? "1.5px solid var(--accent)" : undefined }}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-sm">{e.title}</div>
                    <div className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>{e.state_id?.name}</div>
                  </div>
                  {statusBadge(e.status)}
                </div>
              </button>
            ))}
            {elections.length === 0 && <p className="text-sm" style={{ color: "var(--ink-muted)" }}>No elections found</p>}
          </div>
        </div>

        {/* Control panel */}
        <div className="lg:col-span-2">
          {!selected ? (
            <div className="card flex items-center justify-center h-64" style={{ color: "var(--ink-muted)" }}>
              <div className="text-center">
                <div className="text-3xl mb-3">🗳</div>
                <p className="text-sm">Select an election to manage</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {error && <Alert type="danger" message={error} hint={errorHint} onClose={() => { setError(""); setErrorHint(""); }} />}
              {success && <Alert type="success" message={success} onClose={() => setSuccess("")} />}

              {/* Status card */}
              <div className="card">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 22 }}>{selected.title}</h2>
                    <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>{selected.state_id?.name}</p>
                  </div>
                  {statusBadge(selected.status)}
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="p-4 rounded-xl" style={{ background: "var(--surface-2)" }}>
                    <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>Start time</div>
                    <div className="text-sm font-medium">{new Date(selected.start_time).toLocaleString()}</div>
                  </div>
                  <div className="p-4 rounded-xl" style={{ background: "var(--surface-2)" }}>
                    <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>End time</div>
                    <div className="text-sm font-medium">{new Date(selected.end_time).toLocaleString()}</div>
                  </div>
                  {selected.status === "ACTIVE" && (
                    <div className="col-span-2 p-4 rounded-xl flex items-center justify-between" style={{ background: "var(--accent-light)" }}>
                      <span className="text-sm" style={{ color: "var(--ink-muted)" }}>Time remaining</span>
                      <Countdown target={selected.end_time} />
                    </div>
                  )}
                  <div className="p-4 rounded-xl" style={{ background: "var(--surface-2)" }}>
                    <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>On-chain ID</div>
                    <div className="mono text-sm">{selected.on_chain_id || "—"}</div>
                  </div>
                  <div className="p-4 rounded-xl" style={{ background: "var(--surface-2)" }}>
                    <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>Results declared</div>
                    <div className="text-sm font-medium" style={{ color: selected.result_declared ? "var(--success)" : "var(--ink-muted)" }}>
                      {selected.result_declared ? "✓ Yes" : "Not yet"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sync warning — shown when DB says active but chain likely ended */}
              {selected.status === "ACTIVE" && selected.on_chain_id && (
                <div className="p-4 rounded-xl text-sm" style={{ background: "var(--warning-light)", color: "var(--warning)", border: "1px solid #fcd34d" }}>
                  <strong>⚠ If voters are seeing "Election already ended" errors:</strong> the blockchain
                  ended the election but the database still shows it as active. Click "End Election Now"
                  below — it will detect the chain state and sync the database automatically.
                </div>
              )}

              {/* Action buttons */}
              <div className="card">
                <h3 className="font-medium mb-4">Actions</h3>
                <div className="flex flex-wrap gap-3">
                  {selected.status === "ACTIVE" && (
                    <button onClick={handleEnd} disabled={loading} className="btn-danger">
                      {loading
                        ? <span className="flex items-center gap-2"><span className="spinner" />{loadingLabel}</span>
                        : "⏹ End election now"}
                    </button>
                  )}
                  {selected.status === "ENDED" && !selected.result_declared && (
                    <button onClick={handleDeclare} disabled={loading} className="btn-primary">
                      {loading
                        ? <span className="flex items-center gap-2"><span className="spinner" />{loadingLabel}</span>
                        : "📊 Declare & publish results"}
                    </button>
                  )}
                  {selected.status === "ENDED" && selected.result_declared && (
                    <div className="flex items-center gap-2 text-sm" style={{ color: "var(--success)" }}>
                      <span>✓</span> Results are declared and publicly visible
                    </div>
                  )}
                  {selected.status === "UPCOMING" && (
                    <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
                      Election will start automatically at {new Date(selected.start_time).toLocaleString()}
                    </p>
                  )}

                  {/* FIX: Force-sync button shown when DB is out of sync with chain */}
                  {selected.status === "ACTIVE" && selected.on_chain_id && (
                    <button
                      onClick={async () => {
                        clearMessages();
                        setLoading(true); setLoadingLabel("Force-syncing database…");
                        try {
                          // Skip the chain call — just force the DB to ENDED
                          const r = await api.post(`/elections/${selected._id}/end`);
                          setSuccess(
                            r.data.alreadyEnded
                              ? "Database synced — election is now marked as ended."
                              : "Election ended and database updated."
                          );
                          load();
                        } catch (e) {
                          setErr(e.response?.data?.message || "Force-sync failed.");
                        } finally { setLoading(false); setLoadingLabel(""); }
                      }}
                      disabled={loading}
                      className="btn-secondary text-sm"
                      style={{ borderColor: "var(--warning)", color: "var(--warning)" }}
                    >
                      🔄 Force-sync DB (skip blockchain)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
