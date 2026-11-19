import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import * as api from "../../auth/api.js";
import { checkSaId } from "../../auth/validate.js";
import { PROGRAM_TYPES, PROVINCES, formatDate } from "../../data/portal.js";
import Field from "../auth/Field.jsx";

function ApplyForm({ program, province, onDone }) {
  const navigate = useNavigate();
  const [idNumber, setIdNumber] = useState("");
  const [course, setCourse] = useState("");
  const [prov, setProv] = useState(province);
  const [other, setOther] = useState(false);
  const [needConfirm, setNeedConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const errs = { id_number: checkSaId(idNumber), course: course.trim().length < 2 ? "Enter the course you did." : "", province: prov ? "" : "Choose your province." };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true);
    try {
      const d = await api.post("/applications", { program_id: program.id, id_number: idNumber.trim(), course: course.trim(), province: prov, accept_other_province: other });
      navigate(`/profile/applications/${d.application.id}`, { state: { message: d.message } });
    } catch (err) {
      if (err.code === "OTHER_PROVINCE") { setNeedConfirm(true); setError(err.message); }
      else { setErrors(err.fields || {}); setError(err.message); }
    } finally { setBusy(false); }
  };

  return (
    <form className="apply-box" onSubmit={submit} noValidate>
      <div className="form-grid">
        <Field id={`id-${program.id}`} label="ID number" error={errors.id_number}><input id={`id-${program.id}`} inputMode="numeric" maxLength={13} value={idNumber} onChange={(e) => setIdNumber(e.target.value)} /></Field>
        <Field id={`course-${program.id}`} label="Course you did" error={errors.course}><input id={`course-${program.id}`} value={course} onChange={(e) => setCourse(e.target.value)} /></Field>
        <Field id={`prov-${program.id}`} label="Your province" error={errors.province}>
          <select id={`prov-${program.id}`} value={prov} onChange={(e) => { setProv(e.target.value); setNeedConfirm(false); setOther(false); }}>
            <option value="">Choose your province</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
      </div>
      {needConfirm && (
        <label className="check">
          <input type="checkbox" checked={other} onChange={(e) => setOther(e.target.checked)} />
          <span>I understand this programme is in {program.province} and I still want to apply.</span>
        </label>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="contact-send" disabled={busy || (needConfirm && !other)}>{busy ? "Applying..." : "Submit application"}</button>
        <button type="button" className="btn ghost sm" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

function ProgramCard({ p, province }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card">
      <div className="row">
        <h3>{p.title}</h3>
        <span className="badge">{PROGRAM_TYPES[p.type]}</span>
      </div>
      <p>{p.description}</p>
      <p className="meta">{p.city ? `${p.city}, ` : ""}{p.province} · Minimum: {p.min_level}{p.positions ? ` · ${p.positions} positions` : ""}{p.closes_at ? ` · Closes ${formatDate(p.closes_at)}` : ""}</p>
      {p.already_applied ? <p className="ok">You already applied for this programme.</p>
        : open ? <ApplyForm program={p} province={province} onDone={() => setOpen(false)} />
        : <button type="button" className="btn lime sm" onClick={() => setOpen(true)}>Apply</button>}
    </div>
  );
}

export default function Programs() {
  const { user } = useAuth();
  const [province, setProvince] = useState(user.province || "");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!province) { setData(null); return; }
    setError("");
    api.get(`/programs/eligible?province=${encodeURIComponent(province)}`).then(setData).catch((e) => setError(e.message));
  }, [province]);

  return (
    <>
      <h2>Programmes you qualify for</h2>
      <div className="filters">
        <select aria-label="Your province" value={province} onChange={(e) => setProvince(e.target.value)}>
          <option value="">Choose your province</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>
      {!province && <p className="notice warn">Choose your province to see the programmes.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {data && !data.verified && (
        <div className="notice warn">{data.message} <Link to="/profile/institutions">Confirm my qualification</Link></div>
      )}
      {data?.verified && (
        <>
          <p className="notice" role="status">Your highest qualification: <b>{data.highest_level}</b>. {data.message}</p>
          {data.in_province.length > 0 && <h2>In {data.province}</h2>}
          {data.in_province.map((p) => <ProgramCard key={p.id} p={p} province={province} />)}
          {data.other_provinces.map((g) => (
            <section key={g.province}>
              <h2>In {g.province}</h2>
              {g.programs.map((p) => <ProgramCard key={p.id} p={p} province={province} />)}
            </section>
          ))}
        </>
      )}
    </>
  );
}
