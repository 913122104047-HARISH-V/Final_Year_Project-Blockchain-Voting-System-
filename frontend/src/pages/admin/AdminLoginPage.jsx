// FIX 1+2+5: AdminLoginPage
// • Separate loading states for each step ("Sending OTP…", "Verifying OTP…", "Verifying face…")
// • error + hint both displayed (face mismatch shows tips)
// • Resend OTP wired to /auth/admin/resend-otp
// • FaceCapture receives verifying prop so overlay shows during API call
// • Error is cleared when user retakes photo or moves back a step
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthCard from "../../components/common/AuthCard.jsx";
import OTPInput from "../../components/common/OTPInput.jsx";
import FaceCapture from "../../components/common/FaceCapture.jsx";
import Alert from "../../components/common/Alert.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import api from "../../utils/api.js";

const STEPS = ["Credentials", "OTP", "Face verify"];

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminId, setAdminId] = useState("");
  const [faceImage, setFaceImage] = useState(null);

  // FIX 5: Separate loading label per step
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("");

  // FIX 1+2: error + hint displayed together
  const [error, setError] = useState("");
  const [errorHint, setErrorHint] = useState("");

  const setErr = (msg, hint = "") => { setError(msg); setErrorHint(hint); };
  const clearError = () => { setError(""); setErrorHint(""); };

  // Step 1: email + password → send OTP
  const handleLogin = async () => {
    if (!email.trim()) return setErr("Please enter your email address.");
    if (!password) return setErr("Please enter your password.");
    setLoading(true); setLoadingLabel("Sending OTP to your email…"); clearError();
    try {
      const r = await api.post("/auth/admin/login", { email: email.trim(), password });
      setAdminId(r.data.adminId);
      setStep(1);
    } catch (e) {
      setErr(
        e.response?.data?.message || "Login failed. Please check your credentials.",
        e.response?.data?.hint || ""
      );
    } finally { setLoading(false); setLoadingLabel(""); }
  };

  // Step 2: verify OTP
  const handleOTP = async (otp) => {
    setLoading(true); setLoadingLabel("Verifying OTP, please wait…"); clearError();
    try {
      await api.post("/auth/admin/verify-otp", { adminId, otp });
      setStep(2);
    } catch (e) {
      setErr(
        e.response?.data?.message || "Incorrect or expired OTP.",
        e.response?.data?.hint || "Check your email for the latest 6-digit code."
      );
    } finally { setLoading(false); setLoadingLabel(""); }
  };

  // FIX 1: Resend OTP
  const handleResendOTP = async () => {
    clearError();
    try {
      await api.post("/auth/admin/resend-otp", { adminId });
    } catch (e) {
      setErr(e.response?.data?.message || "Failed to resend OTP.");
      throw e; // Let OTPInput handle the error display
    }
  };

  // Step 3: face verification
  const handleFace = async () => {
    if (!faceImage) return setErr("Please capture your photo first.");
    setLoading(true); setLoadingLabel("Verifying your face…"); clearError();
    try {
      const r = await api.post("/auth/admin/verify-face", { adminId, faceImage });
      login(r.data.token, r.data.admin, "admin");
      navigate("/admin/dashboard");
    } catch (e) {
      // FIX 2: Show specific face mismatch message + hint — never redirect silently
      setErr(
        e.response?.data?.message || "Face verification failed.",
        e.response?.data?.hint || "Try better lighting and look straight at the camera."
      );
      // FIX 2: Reset captured image so user can retake without clicking retake
      setFaceImage(null);
    } finally { setLoading(false); setLoadingLabel(""); }
  };

  return (
    <AuthCard title="Admin login" subtitle="Multi-factor authentication required" backTo="/" backLabel="Home">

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
              <div className="w-6 h-px flex-shrink-0" style={{ background: "var(--surface-3)" }} />
            )}
          </div>
        ))}
      </div>

      {/* FIX 1+2: error shown with hint */}
      {error && (
        <div className="mb-4">
          <Alert type="danger" message={error} hint={errorHint} onClose={clearError} />
        </div>
      )}

      {/* Step 0: credentials */}
      {step === 0 && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="label">Email address</label>
            <input className="input-field" type="email" placeholder="admin@example.com"
              value={email} onChange={e => { setEmail(e.target.value); clearError(); }}
              onKeyDown={e => e.key === "Enter" && handleLogin()}
              autoFocus />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input-field" type="password" placeholder="••••••••"
              value={password} onChange={e => { setPassword(e.target.value); clearError(); }}
              onKeyDown={e => e.key === "Enter" && handleLogin()} />
          </div>
          {/* FIX 5: loading label shown in button */}
          <button className="btn-primary mt-1" onClick={handleLogin} disabled={loading}>
            {loading
              ? <span className="flex items-center gap-2"><span className="spinner" />{loadingLabel}</span>
              : "Send OTP →"}
          </button>
        </div>
      )}

      {/* Step 1: OTP */}
      {step === 1 && (
        <div className="flex flex-col gap-6">
          <div className="p-4 rounded-xl text-center" style={{ background: "var(--accent-light)" }}>
            <p className="text-sm" style={{ color: "var(--accent)" }}>
              OTP sent to <strong>{email}</strong>. Valid for 10 minutes.
            </p>
          </div>
          {/* FIX 1+5: OTPInput has resend + loading state */}
          <OTPInput
            onComplete={handleOTP}
            onResend={handleResendOTP}
            loading={loading}
          />
          {/* FIX 5: loading label below input */}
          {loading && (
            <p className="text-center text-sm" style={{ color: "var(--ink-muted)" }}>
              {loadingLabel}
            </p>
          )}
          <button className="btn-secondary text-sm" onClick={() => { setStep(0); clearError(); }}>
            ← Change email
          </button>
        </div>
      )}

      {/* Step 2: face */}
      {step === 2 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
            Capture a live photo. We will compare it with your registered face photo.
          </p>
          {/* FIX 2+5: verifying prop shows overlay on the captured image */}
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
              ? <span className="flex items-center gap-2"><span className="spinner" />{loadingLabel}</span>
              : "Verify & Login →"}
          </button>
        </div>
      )}

    </AuthCard>
  );
}
