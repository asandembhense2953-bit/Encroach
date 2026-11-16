import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { checkName, checkPhone } from "../../auth/validate.js";
import AuthShell from "./AuthShell.jsx";
import Field from "./Field.jsx";

function validate(v) {
  const errors = {};
  const set = (k, msg) => msg && (errors[k] = msg);
  set("name", checkName(v.name, "Name"));
  set("surname", checkName(v.surname, "Surname"));
  set("cellphone", checkPhone(v.cellphone));
  return errors;
}

// Shows the user's own details and lets them change them. Email is shown but cannot be changed here.
export default function Profile() {
  const { user, updateProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: user.name, surname: user.surname, cellphone: user.cellphone, address: user.address });
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const errors = submitted ? validate(values) : {};
  const changed = ["name", "surname", "cellphone", "address"].some((k) => values[k].trim() !== user[k]);
  const bind = (name, type = "text", autoComplete) => ({
    id: `profile-${name}`,
    type,
    autoComplete,
    value: values[name],
    onChange: (e) => {
      setSaved(false);
      setValues({ ...values, [name]: e.target.value });
    },
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `profile-${name}-error` : undefined,
  });

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(validate(values)).length) return;
    setBusy(true);
    await updateProfile(values);
    setBusy(false);
    setSaved(true);
  };

  const leave = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <AuthShell eyebrow="MY ACCOUNT" title={`Hello, ${user.name}`} intro="These are your details. Change anything and save." wide>
      <form className="auth-form two" onSubmit={submit} noValidate>
        <Field id="profile-name" label="Name" error={errors.name}>
          <input {...bind("name", "text", "given-name")} />
        </Field>
        <Field id="profile-surname" label="Surname" error={errors.surname}>
          <input {...bind("surname", "text", "family-name")} />
        </Field>
        <Field id="profile-cellphone" label="Cellphone number" error={errors.cellphone}>
          <input {...bind("cellphone", "tel", "tel")} />
        </Field>
        <Field id="profile-email" label="Email" hint="Your email cannot be changed here.">
          <input id="profile-email" type="email" value={user.email} readOnly />
        </Field>
        <Field id="profile-address" label="Address" wide>
          <input {...bind("address", "text", "street-address")} />
        </Field>
        <div className="field wide auth-row">
          <button type="submit" className="contact-send" disabled={busy || !changed}>
            {busy ? "Saving..." : "Save changes"}
          </button>
          <button type="button" className="btn ghost" onClick={leave}>
            Sign out
          </button>
        </div>
        {saved && (
          <p className="msg-ok wide" role="status">
            Your details were saved.
          </p>
        )}
      </form>
    </AuthShell>
  );
}
