import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { confirmEmail } from "../../auth/authApi.js";
import AuthShell from "./AuthShell.jsx";

// The page the link in the confirmation email opens.
export default function ConfirmEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState(token ? "working" : "invalid");
  const [email, setEmail] = useState("");
  const started = useRef(false); // a link works once, so only ask the server one time even in development double-runs

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    confirmEmail(token)
      .then((e) => {
        setEmail(e);
        setStatus("done");
      })
      .catch(() => setStatus("invalid"));
  }, [token]);

  if (status === "working") {
    return (
      <AuthShell eyebrow="CONFIRMING" title="Confirming your email">
        <p role="status">One moment...</p>
      </AuthShell>
    );
  }
  if (status === "done") {
    return (
      <AuthShell eyebrow="ALL SET" title="Email confirmed" intro="Your account is ready.">
        <div className="auth-stack">
          <p>Thank you. You can now sign in and see your details.</p>
          <Link className="btn lime" to="/signin" state={{ email }}>
            Sign in
          </Link>
        </div>
      </AuthShell>
    );
  }
  return (
    <AuthShell eyebrow="LINK PROBLEM" title="This link does not work" intro="It may be old, or it may already have been used.">
      <div className="auth-stack">
        <p>Try signing in. If your email is not confirmed yet, you can ask for a new link there.</p>
        <Link className="btn lime" to="/signin">
          Go to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
