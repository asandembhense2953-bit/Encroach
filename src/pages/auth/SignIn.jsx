import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { DEMO, resendConfirmation } from "../../auth/authApi.js";
import { checkEmail } from "../../auth/validate.js";
import AuthShell from "./AuthShell.jsx";
import Field from "./Field.jsx";

export default function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const errors = submitted ? { email: checkEmail(email), password: password ? "" : "Enter your password." } : {};

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setFormError("");
    setUnconfirmed(false);
    if (checkEmail(email) || !password) return;
    setBusy(true);
    try {
      await signIn(email, password);
      navigate(location.state?.from || "/profile", { replace: true });
    } catch (err) {
      if (err.message === "unconfirmed") {
        setUnconfirmed(true);
        setFormError("Please confirm your email address first. We sent you a link when you signed up.");
      } else {
        setFormError("The email or password is not correct.");
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    const { token } = await resendConfirmation(email);
    navigate("/check-email", { state: { email, token } });
  };

  return (
    <AuthShell eyebrow="WELCOME BACK" title="Sign in" intro="Sign in to see and update your details.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field id="signin-email" label="Email" error={errors.email}>
          <input id="signin-email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={errors.email ? "true" : undefined} aria-describedby={errors.email ? "signin-email-error" : undefined} />
        </Field>
        <Field id="signin-password" label="Password" error={errors.password}>
          <input id="signin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={errors.password ? "true" : undefined} aria-describedby={errors.password ? "signin-password-error" : undefined} />
        </Field>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
            {unconfirmed && (
              <>
                {" "}
                <button type="button" className="link-btn" onClick={resend}>
                  Send the link again
                </button>
              </>
            )}
          </p>
        )}
        <button type="submit" className="contact-send" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
        <p className="auth-alt">
          <Link to="/forgot-password">Forgot your password?</Link>
        </p>
        <p className="auth-alt">
          New here? <Link to="/signup">Create an account</Link>
        </p>
        {DEMO && <p className="demo-note">Demo mode: there are no real accounts yet. Sign up first, confirm your email, then sign in with any password.</p>}
      </form>
    </AuthShell>
  );
}
