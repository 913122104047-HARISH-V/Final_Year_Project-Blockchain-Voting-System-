import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { connectWallet, formatAddress } from "../../utils/blockchain.js";
import Alert from "../../components/common/Alert.jsx";
import api from "../../utils/api.js";

export default function VoterDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [election, setElection] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [txHash, setTxHash] = useState(null);
  const [wallet, setWallet] = useState(localStorage.getItem("walletAddress") || "");
  const [walletLoading, setWalletLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/elections/active").then(r => {
      const el = r.data.data;
      setElection(el);
      if (el) {
        api.get(`/elections/${el._id}/vote-status`)
          .then(r2 => {
            setHasVoted(r2.data.hasVoted);
            if (r2.data.tracking?.transaction_hash) setTxHash(r2.data.tracking.transaction_hash);
          })
          .catch(() => {});
      }
    }).catch(() => {});
  }, []);

  const handleConnectWallet = async () => {
    setWalletLoading(true); setError("");
    try {
      const { address } = await connectWallet();
      // Bind wallet to voter
      await api.post("/voters/bind-wallet", { wallet_address: address });
      localStorage.setItem("walletAddress", address);
      setWallet(address);
    } catch (e) { setError(e.message || "Failed to connect wallet"); }
    finally { setWalletLoading(false); }
  };

  const handleLogout = () => { logout(); navigate("/"); };

  const statusBadge = (s) => {
    if (s === "ACTIVE") return <span className="badge-active"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />Live</span>;
    if (s === "UPCOMING") return <span className="badge-upcoming">Upcoming</span>;
    return <span className="badge-ended">Ended</span>;
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--surface-2)" }}>
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-6 py-4"
        style={{ background: "var(--surface)", borderBottom: "1px solid var(--surface-3)" }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
            style={{ background: "var(--accent)" }}>B</div>
          <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 18 }}>BlockVote</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="chain-badge">Sepolia Testnet</span>
          {wallet && <span className="chain-badge">{formatAddress(wallet)}</span>}
          <button onClick={handleLogout} className="btn-secondary text-sm px-3 py-1.5">Logout</button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        {/* Greeting */}
        <div className="mb-8 animate-fade-in">
          <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 32 }}>
            Hello, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>
            Constituency: <strong>{user?.constituency?.name || "—"}</strong>
          </p>
        </div>

        {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}

        {/* Wallet connection */}
        {!wallet && (
          <div className="card mb-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: "var(--warning-light)" }}>🦊</div>
            <div className="flex-1">
              <div className="font-medium mb-1">Connect your wallet</div>
              <p className="text-sm mb-3" style={{ color: "var(--ink-muted)" }}>
                Connect MetaMask to cast your vote on the blockchain.
              </p>
              <button className="btn-primary" onClick={handleConnectWallet} disabled={walletLoading}>
                {walletLoading ? <span className="spinner" /> : "🦊 Connect MetaMask"}
              </button>
            </div>
          </div>
        )}

        {wallet && (
          <div className="card mb-6 flex items-center gap-4 p-4" style={{ background: "var(--success-light)", border: "1px solid #d1fae5" }}>
            <div className="text-xl">✅</div>
            <div>
              <div className="font-medium text-sm" style={{ color: "var(--success)" }}>Wallet connected</div>
              <div className="mono text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>{wallet}</div>
            </div>
          </div>
        )}

        {/* Election card */}
        {election ? (
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="text-xs font-medium mb-1" style={{ color: "var(--ink-faint)" }}>ACTIVE ELECTION</div>
                <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 24 }}>{election.title}</h2>
                <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>{election.state_id?.name}</p>
              </div>
              {statusBadge(election.status)}
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="p-3 rounded-xl text-sm" style={{ background: "var(--surface-2)" }}>
                <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>Ends</div>
                <div className="font-medium">{new Date(election.end_time).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl text-sm" style={{ background: "var(--surface-2)" }}>
                <div className="text-xs mb-1" style={{ color: "var(--ink-muted)" }}>Your vote status</div>
                <div className="font-medium" style={{ color: hasVoted ? "var(--success)" : "var(--ink)" }}>
                  {hasVoted ? "✓ Voted" : "Not voted yet"}
                </div>
              </div>
            </div>

            {hasVoted ? (
              <div className="p-4 rounded-xl" style={{ background: "var(--success-light)", border: "1px solid #d1fae5" }}>
                <div className="font-medium text-sm mb-1" style={{ color: "var(--success)" }}>✓ Your vote has been recorded on the blockchain</div>
                {txHash && (
                  <div className="text-xs mono mt-1" style={{ color: "var(--ink-muted)" }}>
                    Tx: {txHash}
                  </div>
                )}
              </div>
            ) : wallet ? (
              <Link to="/voter/vote" className="btn-primary w-full justify-center text-base py-3">
                🗳 Cast Your Vote →
              </Link>
            ) : (
              <div className="text-sm text-center py-3" style={{ color: "var(--ink-muted)" }}>
                Connect your wallet to vote
              </div>
            )}
          </div>
        ) : (
          <div className="card flex items-center justify-center py-16">
            <div className="text-center" style={{ color: "var(--ink-muted)" }}>
              <div className="text-3xl mb-3">🗳</div>
              <p>No active election at the moment</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
