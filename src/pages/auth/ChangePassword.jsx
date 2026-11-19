import { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as api from "../../auth/api.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { checkPassword } from "../../auth/validate.js";
import AuthShell from "./AuthShell.jsx";
import Field from "./Field.jsx";

// Admins created by the super admin start with a temporary password and must change it here.
export default function ChangePassword() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!current || checkPassword(next)) return;
    setBusy(true);
    setError("");
    try {
      await api.post("/auth/change-password", { currentPassword: current, newPassword: next });
      await refreshUser();
      navigate(user.role === "user" ? "/profile" : "/admin", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell eyebrow="SECURITY" title="Change your password" intro={user.mustChangePassword ? "You signed in with a temporary password. Choose your own before you continue." : "Choose a new password."}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field id="cp-current" label="Current password" error={submitted && !current ? "Enter your current password." : ""}>
          <input id="cp-current" type="password" autoComplete="current-password" autoFocus value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field id="cp-new" label="New password" error={submitted ? checkPassword(next) : ""} hint="At least 8 characters, with a capital letter, a small letter and a number.">
          <input id="cp-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="contact-send" disabled={busy}>{busy ? "Saving..." : "Save new password"}</button>
      </form>
    </AuthShell>
  );
}
