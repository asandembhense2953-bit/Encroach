import { useEffect, useState } from "react";
import * as api from "../../auth/api.js";
import { checkEmail, checkName, checkPhone, cleanPhone } from "../../auth/validate.js";
import { formatDate } from "../../data/portal.js";
import Field from "../auth/Field.jsx";

export default function Admins() {
  const [list, setList] = useState(null);
  const [f, setF] = useState({ name: "", surname: "", email: "", cellphone: "" });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const load = () => api.get("/superadmin/admins").then((d) => setList(d.admins)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setMsg(""); setError("");
    const errs = { name: checkName(f.name, "Name"), surname: checkName(f.surname, "Surname"), email: checkEmail(f.email), cellphone: checkPhone(f.cellphone) };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    try {
      const d = await api.post("/superadmin/admins", { ...f, cellphone: cleanPhone(f.cellphone) });
      setMsg(d.emailSent ? "Admin created. A temporary password was emailed to them." : "Admin created, but the email could not be sent. Check the mail settings.");
      setF({ name: "", surname: "", email: "", cellphone: "" });
      load();
    } catch (err) { setErrors(err.fields || {}); setError(err.message); }
  };
  const toggle = async (a) => { try { await api.patch(`/superadmin/admins/${a.id}/active`, { is_active: !a.is_active }); load(); } catch (e) { setError(e.message); } };

  return (
    <>
      <h2>Create an admin</h2>
      <form className="card" onSubmit={create} noValidate>
        <div className="form-grid">
          <Field id="a-name" label="Name" error={errors.name}><input id="a-name" value={f.name} onChange={set("name")} /></Field>
          <Field id="a-surname" label="Surname" error={errors.surname}><input id="a-surname" value={f.surname} onChange={set("surname")} /></Field>
          <Field id="a-email" label="Email" error={errors.email}><input id="a-email" type="email" value={f.email} onChange={set("email")} /></Field>
          <Field id="a-cell" label="Cellphone" error={errors.cellphone}><input id="a-cell" value={f.cellphone} onChange={set("cellphone")} /></Field>
        </div>
        {msg && <p className="msg-ok" role="status">{msg}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="contact-send">Create admin</button>
      </form>
      <h2>Admins</h2>
      <div className="table-wrap card">
        <table className="t">
          <thead><tr><th>Name</th><th>Email</th><th>Last sign in</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list?.map((a) => (
              <tr key={a.id}><td>{a.name} {a.surname}</td><td>{a.email}</td><td>{formatDate(a.last_login_at) || "Never"}</td>
                <td><span className={`badge ${a.is_active ? "open" : "closed"}`}>{a.is_active ? "Active" : "Off"}</span></td>
                <td><button className="btn ghost sm" onClick={() => toggle(a)}>{a.is_active ? "Switch off" : "Switch on"}</button></td></tr>
            ))}
            {list?.length === 0 && <tr><td colSpan="5" className="meta">No admins yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
