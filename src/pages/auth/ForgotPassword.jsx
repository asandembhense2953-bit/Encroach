import { useState } from "react";
import { Link } from "react-router-dom";
import * as api from "../../auth/api.js";
import { checkEmail, checkPassword } from "../../auth/validate.js";
import PasswordField from "../../components/PasswordField.jsx";
import AuthShell from "./AuthShell.jsx";
import Field from "./Field.jsx";

// Step 1: ask for a code by email. Step 2: type the code and choose a new password.
export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (work) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const askCode = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (checkEmail(email)) return;
    run(async () => {
      await api.post("/auth/forgot-password", { email: email.trim() });
      setStep(2);
      setSubmitted(false);
    });
  };

  const reset = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!/^\d{6}$/.test(code) || checkPassword(password)) return;
    run(async () => {
      await api.post("/auth/reset-password", { email: email.trim(), code, password });
      setDone(true);
    });
  };

  if (done) {
    return (
      <AuthShell eyebrow="ALL DONE" title="Password changed" intro="You can now sign in with your new password.">
        <Link className="btn lime" to="/signin" state={{ email }}>
          Go to sign in
        </Link>
      </AuthShell>
    );
  }

  if (step === 2) {
    const passwordError = submitted ? checkPassword(password) : "";
    return (
      <AuthShell eyebrow="CHECK YOUR EMAIL" title="Choose a new password" intro={`If ${email} has an account, we sent it a 6 digit code.`}>
        <form className="auth-form" onSubmit={reset} noValidate>
          <Field id="reset-code" label="6 digit code" error={submitted && !/^\d{6}$/.test(code) ? "Enter the 6 digit code." : ""}>
            <input id="reset-code" className="otp-input" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          </Field>
          <Field id="reset-password" label="New password" error={passwordError} hint="At least 8 characters, with a capital letter, a small letter and a number.">
            <PasswordField
              id="reset-password"
              label=""
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              showStrength
              required={false}
              ariaInvalid={passwordError ? "true" : undefined}
              ariaDescribedby={passwordError ? "reset-password-error" : undefined}
            />
          </Field>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="contact-send" disabled={busy}>{busy ? "Saving..." : "Change password"}</button>
          <p className="auth-alt"><button type="button" className="link-btn" onClick={() => setStep(1)}>Use a different email</button></p>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow="NEED HELP" title="Forgot password" intro="Enter your email and we will send you a 6 digit code.">
      <form className="auth-form" onSubmit={askCode} noValidate>
        <Field id="forgot-email" label="Email" error={submitted ? checkEmail(email) : ""}>
          <input id="forgot-email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="contact-send" disabled={busy}>{busy ? "Sending..." : "Send code"}</button>
        <p className="auth-alt"><Link to="/signin">Back to sign in</Link></p>
      </form>
    </AuthShell>
  );
}
