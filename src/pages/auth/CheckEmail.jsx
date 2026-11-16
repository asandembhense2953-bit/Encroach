import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { DEMO, resendConfirmation } from "../../auth/authApi.js";
import AuthShell from "./AuthShell.jsx";

// Shown right after sign up. The real confirmation email comes from the backend.
export default function CheckEmail() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [note, setNote] = useState("");
  const email = state?.email;
  const [token, setToken] = useState(state?.token);

  if (!email) return <Navigate to="/signup" replace />;

  const resend = async () => {
    const result = await resendConfirmation(email);
    if (result.token) setToken(result.token);
    setNote("We have sent the link again. Check your inbox and your spam folder.");
  };

  return (
    <AuthShell eyebrow="ONE MORE STEP" title="Check your email" intro={`We sent a confirmation link to ${email}.`}>
      <div className="auth-stack">
        <p>Open the email and click the link to confirm your account. After that you can sign in.</p>
        <p>Cannot find it? Look in your spam folder, or ask for a new link.</p>
        <div className="auth-row">
          <button type="button" className="btn ghost" onClick={resend}>
            Send the link again
          </button>
          <Link className="btn lime" to="/signin" state={{ email }}>
            Go to sign in
          </Link>
        </div>
        {note && (
          <p className="msg-ok" role="status">
            {note}
          </p>
        )}
        {DEMO && token && (
          <div className="demo-note">
            Demo mode: no real email is sent yet. To try the next step, use this stand-in for the link in the email:{" "}
            <button type="button" className="link-btn" onClick={() => navigate(`/confirm-email?token=${token}`)}>
              Confirm my email
            </button>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
