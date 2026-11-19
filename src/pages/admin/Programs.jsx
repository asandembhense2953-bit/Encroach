import { useEffect, useState } from "react";
import * as api from "../../auth/api.js";
import { LEVELS, PROGRAM_TYPES, PROVINCES, formatDate } from "../../data/portal.js";
import Field from "../auth/Field.jsx";

const empty = { title: "", type: "internship", description: "", field_of_study: "Information Technology", province: "", city: "", min_level: "diploma", positions: "", opens_at: "", closes_at: "", status: "draft" };

function Form({ initial, onSaved, onCancel }) {
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setError(""); setErrors({});
    const body = { ...f, city: f.city || null, positions: f.positions ? Number(f.positions) : null, opens_at: f.opens_at || null, closes_at: f.closes_at || null };
    try {
      if (f.id) await api.put(`/admin/programs/${f.id}`, body); else await api.post("/admin/programs", body);
      onSaved();
    } catch (err) { setErrors(err.fields || {}); setError(err.message); }
  };
  return (
    <form className="card" onSubmit={submit} noValidate>
      <h3>{f.id ? "Edit programme" : "New internship or learnership"}</h3>
      <div className="form-grid">
        <Field id="pr-title" label="Title" error={errors.title}><input id="pr-title" value={f.title} onChange={set("title")} /></Field>
        <Field id="pr-type" label="Type"><select id="pr-type" value={f.type} onChange={set("type")}>{Object.entries(PROGRAM_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field id="pr-prov" label="Province" error={errors.province}><select id="pr-prov" value={f.province} onChange={set("province")}><option value="">Choose</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field id="pr-city" label="City (optional)"><input id="pr-city" value={f.city || ""} onChange={set("city")} /></Field>
        <Field id="pr-level" label="Minimum qualification"><select id="pr-level" value={f.min_level} onChange={set("min_level")}>{Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field id="pr-pos" label="Positions"><input id="pr-pos" type="number" min="1" value={f.positions || ""} onChange={set("positions")} /></Field>
        <Field id="pr-open" label="Opens" error={errors.opens_at}><input id="pr-open" type="date" value={f.opens_at || ""} onChange={set("opens_at")} /></Field>
        <Field id="pr-close" label="Closes" error={errors.closes_at}><input id="pr-close" type="date" value={f.closes_at || ""} onChange={set("closes_at")} /></Field>
        <Field id="pr-status" label="Status"><select id="pr-status" value={f.status} onChange={set("status")}><option value="draft">Draft (hidden)</option><option value="open">Open (students can apply)</option><option value="closed">Closed</option></select></Field>
        <Field id="pr-desc" label="Description" error={errors.description} wide><textarea id="pr-desc" value={f.description} onChange={set("description")} /></Field>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="contact-send">Save</button>
        <button type="button" className="btn ghost sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Programs() {
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const load = () => api.get("/admin/programs").then((d) => setList(d.programs)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const setStatus = async (p, status) => { try { await api.patch(`/admin/programs/${p.id}/status`, { status }); load(); } catch (e) { setError(e.message); } };
  const iso = (v) => (v ? String(v).slice(0, 10) : "");

  return (
    <>
      <div className="row"><h2>Internships and learnerships</h2>{!editing && <button className="btn lime sm" onClick={() => setEditing(empty)}>Add new</button>}</div>
      {error && <p className="form-error">{error}</p>}
      {editing && <Form initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {!list && <p className="portal-loading">Loading...</p>}
      {list?.map((p) => (
        <div className="card" key={p.id}>
          <div className="row"><h3>{p.title}</h3><span className={`badge ${p.status}`}>{p.status}</span></div>
          <p className="meta">{PROGRAM_TYPES[p.type]} · {p.province} · Minimum: {p.min_level_label} · {p.applications} application(s){p.closes_at ? ` · Closes ${formatDate(p.closes_at)}` : ""}</p>
          <div className="row" style={{ justifyContent: "flex-start" }}>
            {p.status !== "open" && <button className="btn lime sm" onClick={() => setStatus(p, "open")}>Activate</button>}
            {p.status === "open" && <button className="btn ghost sm" onClick={() => setStatus(p, "closed")}>Close</button>}
            <button className="btn ghost sm" onClick={() => setEditing({ ...p, opens_at: iso(p.opens_at), closes_at: iso(p.closes_at) })}>Edit</button>
          </div>
        </div>
      ))}
    </>
  );
}
