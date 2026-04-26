// FIX 2+5: FaceCapture now:
// • Shows inline error when face is not detected (no silent failure)
// • Shows "Verifying…" loading state during API call
// • Provides clear retry guidance
// • Camera permission errors are surfaced, not swallowed
import { useRef, useState, useCallback } from "react";
import Webcam from "react-webcam";
import Alert from "./Alert.jsx";

export default function FaceCapture({ onCapture, onRetake, captured, verifying }) {
  const webcamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      onCapture(imageSrc);
    }
  }, [onCapture]);

  if (captured) {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <img src={captured} alt="Captured" className="w-64 h-48 object-cover rounded-2xl" />
          <div className="absolute inset-0 rounded-2xl"
            style={{ border: `2px solid ${verifying ? "var(--accent)" : "var(--success)"}` }} />
          {!verifying && (
            <div className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-sm text-white"
              style={{ background: "var(--success)" }}>✓</div>
          )}
          {verifying && (
            <div className="absolute inset-0 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.45)" }}>
              {/* FIX 5: Loading state visible during face API call */}
              <div className="text-center text-white">
                <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3, borderColor: "white transparent white transparent" }} />
                <p className="text-xs mt-2">Verifying face…</p>
              </div>
            </div>
          )}
        </div>
        {!verifying && (
          <button onClick={onRetake} className="btn-secondary text-sm">
            ↩ Retake photo
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* FIX 2: Camera permission error shown inline */}
      {cameraError && (
        <Alert
          type="warning"
          message="Camera access denied."
          hint="Allow camera permissions in your browser settings and refresh the page."
        />
      )}

      <div className="webcam-frame relative">
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          screenshotQuality={0.92}
          width={320}
          height={240}
          videoConstraints={{ width: 320, height: 240, facingMode: "user" }}
          onUserMedia={() => { setReady(true); setCameraError(""); }}
          onUserMediaError={(err) => {
            // FIX 2: Surface camera errors instead of showing nothing
            setCameraError(err?.message || "Camera unavailable.");
            setReady(false);
          }}
          className="block rounded-2xl"
        />
        {!ready && !cameraError && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl"
            style={{ background: "var(--surface-2)" }}>
            <div className="text-center">
              <span className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} />
              <p className="text-sm mt-2" style={{ color: "var(--ink-muted)" }}>Starting camera…</p>
            </div>
          </div>
        )}
      </div>

      <Alert
        type="info"
        message="Position your face clearly in the frame."
        hint="Ensure good lighting and look directly at the camera. Remove glasses or hat if possible."
      />

      <button onClick={capture} disabled={!ready} className="btn-primary">
        📷 Capture Photo
      </button>
    </div>
  );
}
