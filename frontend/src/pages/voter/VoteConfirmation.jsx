import { useLocation, Link } from "react-router-dom";

export default function VoteConfirmation() {
  const { state } = useLocation();
  const { txHash, candidate, election } = state || {};

  if (!txHash) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--surface-2)" }}>
        <div className="card text-center" style={{ maxWidth: 400 }}>
          <p style={{ color: "var(--ink-muted)" }}>No confirmation data found.</p>
          <Link to="/voter/dashboard" className="btn-primary mt-4 inline-block">Go to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "var(--surface-2)" }}>
      <div className="animate-fade-in w-full" style={{ maxWidth: 520 }}>
        {/* Success checkmark */}
        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 rounded-full flex items-center justify-center animate-pulse-ring"
            style={{ background: "var(--success-light)", border: "3px solid var(--success)" }}>
            <span style={{ fontSize: 44 }}>✓</span>
          </div>
        </div>

        <div className="card text-center mb-6">
          <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 32, marginBottom: 8 }}>
            Vote Cast!
          </h1>
          <p className="text-sm" style={{ color: "var(--ink-muted)", marginBottom: 24 }}>
            Your vote has been permanently recorded on the Ethereum blockchain.
          </p>

          {/* Voted for */}
          <div className="p-4 rounded-xl mb-6 flex items-center gap-4 text-left"
            style={{ background: "var(--surface-2)" }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
              style={{ background: "var(--success-light)" }}>
              {candidate?.party_id?.symbol || "🏳"}
            </div>
            <div>
              <div className="text-xs mb-0.5" style={{ color: "var(--ink-faint)" }}>YOUR VOTE</div>
              <div className="font-semibold">{candidate?.name}</div>
              <div className="text-sm" style={{ color: "var(--ink-muted)" }}>{candidate?.party_id?.name}</div>
            </div>
          </div>

          {/* Tx hash */}
          <div className="text-left p-4 rounded-xl" style={{ background: "var(--surface-2)", border: "1px solid var(--surface-3)" }}>
            <div className="text-xs font-medium mb-2" style={{ color: "var(--ink-faint)" }}>BLOCKCHAIN TRANSACTION</div>
            <div className="mono text-xs break-all" style={{ color: "var(--ink-muted)" }}>{txHash}</div>
            <a
              href={`https://sepolia.etherscan.io/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs mt-2 inline-flex items-center gap-1"
              style={{ color: "var(--accent)" }}
            >
              View on Etherscan ↗
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Link to="/voter/dashboard" className="btn-primary w-full justify-center py-3">
            Back to Dashboard
          </Link>
          <div className="text-center text-xs" style={{ color: "var(--ink-faint)" }}>
            Results will be published once the election ends
          </div>
        </div>
      </div>
    </div>
  );
}
