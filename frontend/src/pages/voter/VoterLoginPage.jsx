// FIX 1+2+5: VoterLoginPage
// • All 3 steps have specific loading labels
// • Face error + hint forwarded from server and shown inline
// • Resend OTP wired to /auth/voter/resend-otp
// • FaceCapture shows "Verifying…" overlay during API call
// • Error cleared on input change / step change
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthCard from "../../components/common/AuthCard.jsx";
import OTPInput from "../../components/common/OTPInput.jsx";
import FaceCapture from "../../components/common/FaceCapture.jsx";
import Alert from "../../components/common/Alert.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import api from "../../utils/api.js";

const STEPS = ["Identifier", "OTP", "Face verify"];

export default function VoterLoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [step, setStep] = useState(0);
  const [identifier, setIdentifier] = useState("");
  const [voterId, setVoterId] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [faceImage, setFaceImage] = useState(null);

  // FIX 5: loading label per step
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("");

  // FIX 1+2: error + hint
  const [error, setError] = useState("");
  const [errorHint, setErrorHint] = useState("");

  const setErr = (msg, hint = "") => { setError(msg); setErrorHint(hint); };
  const clearError = () => { setError(""); setErrorHint(""); };

  // Step 1: identifier → send OTP
  const handleLogin = async () => {
    if (!identifier.trim()) return setErr("Please enter your registered email or mobile number.");
    setLoading(true); setLoadingLabel("Sending OTP to your email…"); clearError();
    try {
      const r = await api.post("/auth/voter/login", { identifier: identifier.trim() });
      setVoterId(r.data.voterId);
      // Show partial email for user confirmation (server sends the message)
      setMaskedEmail(r.data.message || "your registered email");
      setStep(1);
    } catch (e) {
      setErr(
        e.response?.data?.message || "Login failed. Please check your details.",
        e.response?.data?.hint || ""
      );
    } finally { setLoading(false); setLoadingLabel(""); }
  };

  // Step 2: verify OTP
  const handleOTP = async (otp) => {
    setLoading(true); setLoadingLabel("Verifying OTP, please wait…"); clearError();
    try {
      await api.post("/auth/voter/verify-otp", { voterId, otp });
      setStep(2);
    } catch (e) {
      setErr(
        e.response?.data?.message || "Incorrect or expired OTP.",
        e.response?.data?.hint || "Check your email inbox for the 6-digit code."
      );
    } finally { setLoading(false); setLoadingLabel(""); }
  };

  // FIX 1: Resend OTP
  const handleResendOTP = async () => {
    clearError();
    try {
      await api.post("/auth/voter/resend-otp", { voterId });
    } catch (e) {
      setErr(e.response?.data?.message || "Failed to resend OTP.");
      throw e;
    }
  };

  // Step 3: face verification
  const handleFace = async () => {
    if (!faceImage) return setErr("Please capture your face photo first.");
    setLoading(true); setLoadingLabel("Verifying your face…"); clearError();
    try {
      const r = await api.post("/auth/voter/verify-face", { voterId, faceImage });
      login(r.data.token, r.data.voter, "voter");
      navigate("/voter/dashboard");
    } catch (e) {
      // FIX 2: Specific face mismatch message + hint — never silent redirect
      setErr(
        e.response?.data?.message || "Face verification failed.",
        e.response?.data?.hint ||
          "Ensure good lighting and look straight at the camera. " +
          "The photo was registered at a different location — that is fine, we only compare faces."
      );
      // FIX 2: Auto-reset so user can retake immediately
      setFaceImage(null);
    } finally { setLoading(false); setLoadingLabel(""); }
  };

  return (
    <AuthCard title="Voter login" subtitle="Verify your identity to cast your vote" backTo="/" backLabel="Home">

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0"
              style={{
                background: i < step ? "var(--success)" : i === step ? "var(--accent)" : "var(--surface-3)",
                color: i <= step ? "white" : "var(--ink-muted)",
              }}>
              {i < step ? "✓" : i + 1}
            </div>
            <span className="text-xs hidden sm:block"
              style={{ color: i === step ? "var(--ink)" : "var(--ink-faint)" }}>{s}</span>
            {i < STEPS.length - 1 && (
              <div className="w-5 h-px flex-shrink-0" style={{ background: "var(--surface-3)" }} />
            )}
          </div>
        ))}
      </div>

      {/* FIX 1+2: error + hint always visible */}
      {error && (
        <div className="mb-4">
          <Alert type="danger" message={error} hint={errorHint} onClose={clearError} />
        </div>
      )}

      {/* Step 0: identifier */}
      {step === 0 && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="label">Email or mobile number</label>
            <input
              className="input-field"
              placeholder="voter@email.com or 9876543210"
              value={identifier}
              onChange={e => { setIdentifier(e.target.value); clearError(); }}
              onKeyDown={e => e.key === "Enter" && handleLogin()}
              autoFocus
            />
            <p className="text-xs mt-1.5" style={{ color: "var(--ink-faint)" }}>
              Use the email or mobile number registered with your voter account.
            </p>
          </div>
          {/* FIX 5: descriptive loading button */}
          <button className="btn-primary" onClick={handleLogin} disabled={loading}>
            {loading
              ? <span className="flex items-center gap-2 justify-center"><span className="spinner" />{loadingLabel}</span>
              : "Send OTP →"}
          </button>
        </div>
      )}

      {/* Step 1: OTP */}
      {step === 1 && (
        <div className="flex flex-col gap-6">
          <div className="p-4 rounded-xl text-sm text-center" style={{ background: "var(--accent-light)", color: "var(--accent)" }}>
            {maskedEmail}
          </div>
          {/* FIX 1+5: resend + loading state in OTPInput */}
          <OTPInput
            onComplete={handleOTP}
            onResend={handleResendOTP}
            loading={loading}
          />
          {loading && (
            <p className="text-center text-sm" style={{ color: "var(--ink-muted)" }}>{loadingLabel}</p>
          )}
          <button className="btn-secondary text-sm" onClick={() => { setStep(0); clearError(); }}>
            ← Use different identifier
          </button>
        </div>
      )}

      {/* Step 2: face */}
      {step === 2 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
            Look directly at the camera. Your face will be compared with your registered photo.
          </p>
          {/* FIX 2+5: verifying overlay on captured image */}
          <FaceCapture
            onCapture={img => { setFaceImage(img); clearError(); }}
            onRetake={() => { setFaceImage(null); clearError(); }}
            captured={faceImage}
            verifying={loading}
          />
          <button
            className="btn-primary mt-1"
            onClick={handleFace}
            disabled={loading || !faceImage}
          >
            {loading
              ? <span className="flex items-center gap-2 justify-center"><span className="spinner" />{loadingLabel}</span>
              : "Verify & Enter →"}
          </button>
        </div>
      )}

    </AuthCard>
  );
}
