import { useState } from "react";
import { Link } from "react-router-dom";
import { DEMO, requestPasswordReset } from "../../auth/authApi.js";
import { checkEmail } from "../../auth/validate.js";
import AuthShell from "./AuthShell.jsx";
import Field from "./Field.jsx";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const error = submitted ? checkEmail(email) : "";

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (checkEmail(email)) return;
    await requestPasswordReset(email);
    setSent(true);
  };

  if (sent) {
    return (
      <AuthShell eyebrow="CHECK YOUR EMAIL" title="Reset link on its way" intro="If an account exists for that email, we have sent a link to reset the password.">
        <div className="auth-stack">
          <p>Open the email and follow the link. Look in your spam folder if you cannot find it.</p>
          {DEMO && <p className="demo-note">Demo mode: no real email is sent yet.</p>}
          <Link className="btn lime" to="/signin">
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow="NEED HELP" title="Forgot password" intro="Enter your email and we will send you a link to choose a new password.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field id="forgot-email" label="Email" error={error}>
          <input id="forgot-email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={error ? "true" : undefined} aria-describedby={error ? "forgot-email-error" : undefined} />
        </Field>
        <button type="submit" className="contact-send">
          Send reset link
        </button>
        <p className="auth-alt">
          <Link to="/signin">Back to sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
