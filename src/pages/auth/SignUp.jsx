import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DEMO, signUp } from "../../auth/authApi.js";
import { checkEmail, checkName, checkPassword, checkPhone } from "../../auth/validate.js";
import AuthShell from "./AuthShell.jsx";
import Field from "./Field.jsx";

const EMPTY = { name: "", surname: "", email: "", cellphone: "", address: "", password: "", confirm: "" };

function validate(v) {
  const errors = {};
  const set = (k, msg) => msg && (errors[k] = msg);
  set("name", checkName(v.name, "Name"));
  set("surname", checkName(v.surname, "Surname"));
  set("email", checkEmail(v.email));
  set("cellphone", checkPhone(v.cellphone));
  set("password", checkPassword(v.password));
  if (!errors.password && v.password !== v.confirm) errors.confirm = "The two passwords do not match.";
  return errors;
}

export default function SignUp() {
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const errors = submitted ? validate(values) : {};
  const bind = (name, type = "text", autoComplete) => ({
    id: `signup-${name}`,
    type,
    autoComplete,
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `signup-${name}-error` : undefined,
  });

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setFormError("");
    if (Object.keys(validate(values)).length) return;
    setBusy(true);
    try {
      const { email, token } = await signUp(values);
      navigate("/check-email", { state: { email, token } });
    } catch (err) {
      setFormError(err.message === "exists" ? "An account with this email already exists. Try signing in instead." : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell eyebrow="JOIN US" title="Sign up" intro="Create your account. We will email you a link to confirm it." wide>
      <form className="auth-form two" onSubmit={submit} noValidate>
        <Field id="signup-name" label="Name" error={errors.name}>
          <input {...bind("name", "text", "given-name")} autoFocus />
        </Field>
        <Field id="signup-surname" label="Surname" error={errors.surname}>
          <input {...bind("surname", "text", "family-name")} />
        </Field>
        <Field id="signup-email" label="Email" error={errors.email}>
          <input {...bind("email", "email", "email")} />
        </Field>
        <Field id="signup-cellphone" label="Cellphone number" error={errors.cellphone}>
          <input {...bind("cellphone", "tel", "tel")} />
        </Field>
        <Field id="signup-address" label="Address (optional)" wide>
          <input {...bind("address", "text", "street-address")} />
        </Field>
        <Field id="signup-password" label="Password" error={errors.password} hint="At least 8 characters.">
          <input {...bind("password", "password", "new-password")} />
        </Field>
        <Field id="signup-confirm" label="Confirm password" error={errors.confirm}>
          <input {...bind("confirm", "password", "new-password")} />
        </Field>
        {formError && (
          <p className="form-error wide" role="alert">
            {formError}
          </p>
        )}
        <div className="field wide">
          <button type="submit" className="contact-send" disabled={busy}>
            {busy ? "Creating account..." : "Create account"}
          </button>
        </div>
        <p className="auth-alt wide">
          Already have an account? <Link to="/signin">Sign in</Link>
        </p>
        {DEMO && <p className="demo-note wide">Demo mode: your details are saved in this browser only, and no real email is sent yet.</p>}
      </form>
    </AuthShell>
  );
}
