import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AuthCard from "../../components/common/AuthCard.jsx";
import FaceCapture from "../../components/common/FaceCapture.jsx";
import Alert from "../../components/common/Alert.jsx";
import api from "../../utils/api.js";

export default function SetupAdminPage() {
  const navigate = useNavigate();
  const [setupDone, setSetupDone] = useState(false);
  const [checking, setChecking] = useState(true);
  const [step, setStep] = useState(1); // 1=details, 2=face
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [faceImage, setFaceImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api.get("/setup/status").then(r => {
      if (!r.data.setupRequired) setSetupDone(true);
    }).finally(() => setChecking(false));
  }, []);

  const handleSubmit = async () => {
    if (!faceImage) return setError("Please capture your face photo.");
    setLoading(true);
    setError("");
    try {
      await api.post("/setup/admin", { ...form, faceImage });
      setSuccess("Admin account created! Redirecting to login…");
      setTimeout(() => navigate("/admin/login"), 2000);
    } catch (e) {
      setError(e.response?.data?.message || "Setup failed");
    } finally {
      setLoading(false);
    }
  };

  if (checking) return (
    <div className="min-h-screen flex items-center justify-center">
      <span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
    </div>
  );

  if (setupDone) return (
    <AuthCard title="Setup already done" subtitle="An admin account already exists." backTo="/admin/login" backLabel="Admin Login">
      <Alert type="info" message="Setup is already complete. Please use the Admin Login page." />
    </AuthCard>
  );

  return (
    <AuthCard
      title="Initial setup"
      subtitle="Create the first admin account. This page is disabled after completion."
      backTo="/"
      backLabel="Home"
    >
      {/* Step indicator */}
      <div className="flex items-center gap-3 mb-6">
        {[1, 2].map(s => (
          <div key={s} className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium"
              style={{
                background: s <= step ? "var(--accent)" : "var(--surface-3)",
                color: s <= step ? "white" : "var(--ink-muted)",
              }}>
              {s < step ? "✓" : s}
            </div>
            <span className="text-xs" style={{ color: s === step ? "var(--ink)" : "var(--ink-faint)" }}>
              {s === 1 ? "Details" : "Face photo"}
            </span>
            {s < 2 && <div className="w-8 h-px" style={{ background: "var(--surface-3)" }} />}
          </div>
        ))}
      </div>

      {error && <div className="mb-4"><Alert type="danger" message={error} /></div>}
      {success && <div className="mb-4"><Alert type="success" message={success} /></div>}

      {step === 1 && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="label">Full name</label>
            <input className="input-field" placeholder="Admin Name"
              value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Email address</label>
            <input className="input-field" type="email" placeholder="admin@example.com"
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input-field" type="password" placeholder="••••••••"
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
          </div>
          <button
            className="btn-primary mt-2"
            onClick={() => {
              if (!form.name || !form.email || !form.password)
                return setError("All fields are required");
              setError(""); setStep(2);
            }}
          >
            Continue →
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
            Capture a clear photo of your face. This will be used for future login verification.
          </p>
          <FaceCapture
            onCapture={setFaceImage}
            onRetake={() => setFaceImage(null)}
            captured={faceImage}
          />
          <div className="flex gap-3 mt-2">
            <button className="btn-secondary flex-1" onClick={() => setStep(1)}>← Back</button>
            <button className="btn-primary flex-1" onClick={handleSubmit} disabled={loading || !faceImage}>
              {loading ? <span className="flex items-center gap-2"><span className="spinner" />Processing face & creating account…</span> : "Create Admin"}
            </button>
          </div>
        </div>
      )}
    </AuthCard>
  );
}
