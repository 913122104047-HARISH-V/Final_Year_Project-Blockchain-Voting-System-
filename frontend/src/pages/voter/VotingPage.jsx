import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import Alert from "../../components/common/Alert.jsx";
import api from "../../utils/api.js";
import {
  connectWallet,
  getContract,
  getCandidatesFromChain,
  castVoteOnChain,
  formatAddress,
} from "../../utils/blockchain.js";

export default function VotingPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [wallet, setWallet] = useState(localStorage.getItem("walletAddress") || "");
  const [selected, setSelected] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/elections/active");
        const el = data.data;
        if (!el) { navigate("/voter/dashboard"); return; }
        setElection(el);

        // Check already voted
        const vs = await api.get(`/elections/${el._id}/vote-status`);
        if (vs.data.hasVoted) { navigate("/voter/dashboard"); return; }

        // Load candidates from blockchain
        if (el.on_chain_id) {
          try {
            const chainCandidates = await getCandidatesFromChain(el.on_chain_id);
            // Get DB candidates to match party info
            const dbRes = await api.get(`/candidates?election_id=${el._id}&constituency_id=${user?.constituency?._id || user?.constituency}`);
            const dbCandidates = dbRes.data.data || [];

            // Merge: use chain vote counts, db for party names/symbols
            const merged = dbCandidates.map((dc) => {
              const chainC = chainCandidates.find((cc) => cc.onChainId === dc.on_chain_id);
              return { ...dc, voteCount: chainC?.voteCount ?? 0 };
            });
            setCandidates(merged.length ? merged : dbCandidates);
          } catch {
            // Fallback to DB candidates if chain fails
            const dbRes = await api.get(`/candidates?election_id=${el._id}`);
            setCandidates(dbRes.data.data || []);
          }
        } else {
          const dbRes = await api.get(`/candidates?election_id=${el._id}`);
          setCandidates(dbRes.data.data || []);
        }
      } catch (e) {
        setError("Failed to load election data");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleConnectWallet = async () => {
    try {
      const { address } = await connectWallet();
      await api.post("/voters/bind-wallet", { wallet_address: address });
      localStorage.setItem("walletAddress", address);
      setWallet(address);
    } catch (e) {
      setError(e.message || "Failed to connect wallet");
    }
  };

  const handleVote = async () => {
    if (!selected) return;
    if (!wallet) return setError("Please connect your MetaMask wallet first");
    setVoting(true);
    setError("");
    try {
      // Cast vote on blockchain
      const { txHash } = await castVoteOnChain(
        election.on_chain_id,
        selected.on_chain_id
      );

      // Record in DB
      await api.post(`/elections/${election._id}/record-vote`, {
        transaction_hash: txHash,
        candidate_id: selected._id,
      });

      navigate("/voter/confirmation", { state: { txHash, candidate: selected, election } });
    } catch (e) {
      setError(e.reason || e.message || "Vote failed. Please try again.");
    } finally {
      setVoting(false);
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--surface-2)" }}>
        <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--surface-2)" }}>
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-6 py-4"
        style={{ background: "var(--surface)", borderBottom: "1px solid var(--surface-3)" }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/voter/dashboard")}
            className="text-sm flex items-center gap-1.5"
            style={{ color: "var(--ink-muted)" }}>
            ← Back
          </button>
          <div className="w-px h-4" style={{ background: "var(--surface-3)" }} />
          <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 18 }}>Cast Your Vote</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="chain-badge">Sepolia</span>
          {wallet && <span className="chain-badge">{formatAddress(wallet)}</span>}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        {/* Election info */}
        {election && (
          <div className="mb-8 animate-fade-in">
            <div className="text-xs font-medium mb-1" style={{ color: "var(--ink-faint)" }}>ELECTION</div>
            <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 28 }}>{election.title}</h1>
            <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>
              {election.state_id?.name} &nbsp;·&nbsp; Ends {new Date(election.end_time).toLocaleString()}
            </p>
          </div>
        )}

        {error && (
          <div className="mb-6">
            <Alert type="danger" message={error} onClose={() => setError("")} />
          </div>
        )}

        {/* Wallet warning */}
        {!wallet && (
          <div className="card mb-6 flex items-center gap-4">
            <div className="text-2xl">🦊</div>
            <div className="flex-1">
              <div className="font-medium text-sm mb-2">Wallet required to vote</div>
              <button className="btn-primary text-sm" onClick={handleConnectWallet}>
                Connect MetaMask
              </button>
            </div>
          </div>
        )}

        {/* Instruction */}
        <div className="p-4 rounded-xl mb-6 text-sm"
          style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
          <strong>Instructions:</strong> Select one candidate below. You cannot change your vote once submitted.
          Your vote will be recorded on the Ethereum blockchain.
        </div>

        {/* Candidate list */}
        <div className="flex flex-col gap-3 mb-8">
          {candidates.length === 0 ? (
            <div className="card text-center py-12">
              <div className="text-3xl mb-3">🗳</div>
              <p style={{ color: "var(--ink-muted)" }}>No candidates in your constituency</p>
            </div>
          ) : (
            candidates.map((c) => {
              const isSelected = selected?._id === c._id;
              return (
                <button
                  key={c._id}
                  onClick={() => { setSelected(c); setConfirming(false); }}
                  className="text-left transition-all duration-150"
                  style={{
                    background: isSelected ? "var(--accent-light)" : "var(--surface)",
                    border: `2px solid ${isSelected ? "var(--accent)" : "var(--surface-3)"}`,
                    borderRadius: 16,
                    padding: "18px 20px",
                    cursor: "pointer",
                    transform: isSelected ? "scale(1.01)" : "scale(1)",
                  }}
                >
                  <div className="flex items-center gap-4">
                    {/* Symbol avatar */}
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                      style={{ background: isSelected ? "var(--accent)" : "var(--surface-2)" }}>
                      {c.party_id?.symbol || "🏳"}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-base">{c.name}</div>
                      <div className="text-sm" style={{ color: "var(--ink-muted)" }}>
                        {c.party_id?.name || "Independent"}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: "var(--ink-faint)" }}>
                        {c.constituency_id?.name}
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all`}
                      style={{
                        borderColor: isSelected ? "var(--accent)" : "var(--surface-3)",
                        background: isSelected ? "var(--accent)" : "transparent",
                      }}>
                      {isSelected && <span style={{ color: "white", fontSize: 10 }}>✓</span>}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Vote button area */}
        {selected && !confirming && (
          <div className="card animate-fade-in" style={{ border: "2px solid var(--accent)" }}>
            <div className="text-sm mb-3" style={{ color: "var(--ink-muted)" }}>You selected:</div>
            <div className="flex items-center gap-3 mb-5">
              <div className="text-2xl">{selected.party_id?.symbol || "🏳"}</div>
              <div>
                <div className="font-semibold">{selected.name}</div>
                <div className="text-sm" style={{ color: "var(--ink-muted)" }}>{selected.party_id?.name}</div>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setSelected(null)}>
                Change
              </button>
              <button className="btn-primary flex-1" onClick={() => setConfirming(true)}>
                Confirm Vote →
              </button>
            </div>
          </div>
        )}

        {/* Final confirmation */}
        {confirming && (
          <div className="card animate-fade-in" style={{ border: "2px solid var(--danger)", background: "var(--danger-light)" }}>
            <div className="text-lg font-semibold mb-2" style={{ color: "var(--danger)" }}>⚠ Final confirmation</div>
            <p className="text-sm mb-4" style={{ color: "var(--ink-muted)" }}>
              You are about to vote for <strong>{selected?.name}</strong> ({selected?.party_id?.name}).
              This action is <strong>irreversible</strong>. MetaMask will ask you to sign the transaction.
            </p>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setConfirming(false)} disabled={voting}>
                Cancel
              </button>
              <button className="btn-danger flex-1" onClick={handleVote} disabled={voting || !wallet}>
                {voting ? (
                  <span className="flex items-center gap-2">
                    <span className="spinner" /> Submitting to blockchain…
                  </span>
                ) : "🗳 Submit Vote"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
