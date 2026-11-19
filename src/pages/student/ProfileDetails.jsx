import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { checkName, checkPhone, cleanPhone } from "../../auth/validate.js";
import { PROVINCES } from "../../data/portal.js";
import Field from "../auth/Field.jsx";

export default function ProfileDetails() {
  const { user, updateProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: user.name, surname: user.surname, cellphone: user.cellphone || "", address: user.address || "", province: user.province || "" });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    const errs = { name: checkName(f.name, "name"), surname: checkName(f.surname, "surname"), cellphone: checkPhone(f.cellphone) };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true);
    try {
      await updateProfile({ ...f, cellphone: cleanPhone(f.cellphone) });
      setMsg("Your details were saved.");
    } catch (err) {
      setErrors(err.fields || {});
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="form-grid">
        <Field id="p-name" label="Name" error={errors.name}><input id="p-name" value={f.name} onChange={set("name")} /></Field>
        <Field id="p-surname" label="Surname" error={errors.surname}><input id="p-surname" value={f.surname} onChange={set("surname")} /></Field>
        <Field id="p-email" label="Email"><input id="p-email" value={user.email} disabled /></Field>
        <Field id="p-cell" label="Cellphone" error={errors.cellphone}><input id="p-cell" value={f.cellphone} onChange={set("cellphone")} /></Field>
        <Field id="p-prov" label="Province">
          <select id="p-prov" value={f.province} onChange={set("province")}>
            <option value="">Choose your province</option>
            {PROVINCES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
        <Field id="p-addr" label="Address" wide><textarea id="p-addr" value={f.address} onChange={set("address")} /></Field>
      </div>
      {msg && <p className="msg-ok" role="status">{msg}</p>}
      <div className="row inline-form">
        <button className="contact-send" disabled={busy}>{busy ? "Saving..." : "Save changes"}</button>
        <button type="button" className="btn ghost" onClick={() => { signOut(); navigate("/"); }}>Sign out</button>
      </div>
    </form>
  );
}
