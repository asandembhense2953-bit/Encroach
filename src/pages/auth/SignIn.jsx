import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { checkEmail } from "../../auth/validate.js";
import PasswordField from "../../components/PasswordField.jsx";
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
                 const destination = ["admin", "super_admin"].includes(data.user.role) ? "/admin" : "/profile";
      navigate(destination, { replace: true });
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

        <PasswordField value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        {errors.password && (
          <p className="form-error" role="alert">
            {errors.password}
          </p>
        )}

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