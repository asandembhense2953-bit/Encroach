import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import * as api from "../../auth/api.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import AuthShell from "./AuthShell.jsx";
import Field from "./Field.jsx";

const COOLDOWN = 60;

// Step 2 of sign up: the user types the 6 digit code that was emailed to them.
export default function VerifyOtp() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { startSession } = useAuth();
  const email = state?.email;
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(COOLDOWN);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!email) return <Navigate to="/signup" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setNote("");
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6 digit code from your email.");
    setError("");
    setBusy(true);
    try {
      const data = await api.post("/auth/verify-otp", { email, code });
      startSession(data);
      navigate("/profile", { replace: true, state: { welcome: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError("");
    try {
      await api.post("/auth/resend-otp", { email });
      setNote("A new code was sent. Check your inbox and spam folder.");
      setWait(COOLDOWN);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthShell eyebrow="ONE MORE STEP" title="Check your email" intro={`We sent a 6 digit code to ${email}. It expires in 10 minutes.`}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field id="otp" label="Verification code" error={error}>
          <input
            id="otp"
            className="otp-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={error ? "otp-error" : undefined}
          />
        </Field>
        {note && (
          <p className="msg-ok" role="status">
            {note}
          </p>
        )}
        <div className="auth-row">
          <button type="submit" className="contact-send" disabled={busy}>
            {busy ? "Checking..." : "Confirm my account"}
          </button>
          <button type="button" className="btn ghost" onClick={resend} disabled={wait > 0}>
            {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
