// FIX 1+5: OTPInput now has:
// • A "Resend OTP" button with 60-second cooldown
// • Loading state while OTP is being verified
// • Auto-submit when all 6 digits entered (existing behaviour kept)
import { useRef, useState, useEffect } from "react";

export default function OTPInput({ length = 6, onComplete, onResend, loading }) {
  const [digits, setDigits] = useState(Array(length).fill(""));
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const inputs = useRef([]);

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const handleChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...digits];
    next[i] = val;
    setDigits(next);
    if (val && i < length - 1) inputs.current[i + 1]?.focus();
    if (next.every(Boolean)) onComplete(next.join(""));
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    const next = [...digits];
    paste.split("").forEach((d, i) => { next[i] = d; });
    setDigits(next);
    if (paste.length === length) onComplete(paste);
    inputs.current[Math.min(paste.length, length - 1)]?.focus();
  };

  const handleResend = async () => {
    if (!onResend || resendCooldown > 0 || resending) return;
    setResending(true);
    try {
      await onResend();
      setDigits(Array(length).fill(""));
      setResendCooldown(60); // 60-second cooldown
      inputs.current[0]?.focus();
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex gap-3 justify-center" onPaste={handlePaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => (inputs.current[i] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={d}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            disabled={loading}
            className="text-center text-xl font-semibold outline-none transition-all"
            style={{
              width: 48,
              height: 56,
              borderRadius: 12,
              border: `2px solid ${d ? "var(--accent)" : "var(--surface-3)"}`,
              background: d ? "var(--accent-light)" : "var(--surface-2)",
              color: "var(--ink)",
              fontFamily: "DM Mono, monospace",
              opacity: loading ? 0.6 : 1,
            }}
            autoFocus={i === 0}
          />
        ))}
      </div>

      {/* FIX 5: Loading state while OTP verifies */}
      {loading && (
        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--ink-muted)" }}>
          <span className="spinner" />
          Verifying OTP, please wait…
        </div>
      )}

      {/* FIX 1: Resend OTP button */}
      {onResend && (
        <div className="text-center">
          {resendCooldown > 0 ? (
            <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
              Resend available in {resendCooldown}s
            </p>
          ) : (
            <button
              onClick={handleResend}
              disabled={resending || loading}
              className="text-xs underline"
              style={{ color: "var(--accent)", background: "none", border: "none", cursor: "pointer" }}
            >
              {resending ? "Sending…" : "Didn't receive it? Resend OTP"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
