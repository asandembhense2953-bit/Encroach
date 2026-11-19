import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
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
  const [busy, setBusy] = useState(false);

  const errors = submitted ? { email: checkEmail(email), password: password ? "" : "Enter your password." } : {};

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setFormError("");
    if (checkEmail(email) || !password) return;
    setBusy(true);
    try {
      const data = await signIn(email.trim(), password);
      if (data.user.mustChangePassword) return navigate("/change-password", { replace: true });
      // Admins and the super admin go to the dashboard, students to their profile
      const from = location.state?.from;
      navigate(data.redirect === "/admin" ? "/admin" : from || "/profile", { replace: true });
    } catch (err) {
      if (err.code === "EMAIL_NOT_VERIFIED") return navigate("/verify-otp", { state: { email: email.trim().toLowerCase() } });
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell eyebrow="WELCOME BACK" title="Sign in" intro="Sign in to see your profile, programmes and applications.">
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
      </form>
    </AuthShell>
  );
}
