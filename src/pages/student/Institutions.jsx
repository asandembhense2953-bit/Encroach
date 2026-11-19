import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import * as api from "../../auth/api.js";
import { INSTITUTION_TYPES, PROVINCES } from "../../data/portal.js";
import Field from "../auth/Field.jsx";

export default function Institutions() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const [mine, setMine] = useState([]);
  const [filters, setFilters] = useState({ q: "", province: "", type: "" });
  const [selected, setSelected] = useState(null);
  const [studentNumber, setStudentNumber] = useState("");
  const [name, setName] = useState(user.name);
  const [surname, setSurname] = useState(user.surname);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
    const t = setTimeout(() => api.get(`/institutions${qs ? "?" + qs : ""}`).then((d) => setList(d.institutions)).catch((e) => setError(e.message)), 200);
    return () => clearTimeout(t);
  }, [filters]);
  useEffect(() => { api.get("/qualifications/mine").then((d) => setMine(d.qualifications)).catch(() => {}); }, [result]);

  const verify = async (e) => {
    e.preventDefault();
    setError(""); setResult(null); setBusy(true);
    try {
      setResult(await api.post("/qualifications/verify", { institution_id: selected.id, student_number: studentNumber, name, surname }));
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  return (
    <>
      {mine.length > 0 && (
        <div className="notice">
          <b>Your confirmed qualifications</b>
          {mine.map((q) => <p key={q.record_id}>{q.level_label} in {q.qualification_name}, {q.institution}</p>)}
        </div>
      )}
      <h2>Universities and colleges offering Information Technology</h2>
      <p className="sub">Choose the institution where you studied, then enter your student number to confirm your qualification.</p>
      <div className="filters">
        <input placeholder="Search by name" aria-label="Search by name" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        <select aria-label="Province" value={filters.province} onChange={(e) => setFilters({ ...filters, province: e.target.value })}>
          <option value="">All provinces</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select aria-label="Type" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
          <option value="">All types</option>{Object.entries(INSTITUTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {!list && <p className="portal-loading">Loading...</p>}
      {list && list.length === 0 && <p className="meta">No institutions match.</p>}
      <div className="grid">
        {list?.map((i) => (
          <button key={i.id} type="button" className="card" style={{ textAlign: "left", cursor: "pointer", color: "inherit", outline: selected?.id === i.id ? "2px solid var(--lime)" : "none" }}
            onClick={() => { setSelected(i); setResult(null); setError(""); }}>
            <h3>{i.name}</h3>
            <p className="meta">{INSTITUTION_TYPES[i.type]} · {i.province}</p>
          </button>
        ))}
      </div>

      {selected && (
        <form className="card" onSubmit={verify} id="verify-form" noValidate>
          <h3>Confirm your qualification at {selected.name}</h3>
          <div className="form-grid">
            <Field id="q-num" label="Student number"><input id="q-num" value={studentNumber} onChange={(e) => setStudentNumber(e.target.value)} /></Field>
            <Field id="q-name" label="Name"><input id="q-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field id="q-surname" label="Surname"><input id="q-surname" value={surname} onChange={(e) => setSurname(e.target.value)} /></Field>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="contact-send" disabled={busy}>{busy ? "Checking..." : "Check my qualification"}</button>
        </form>
      )}
      {!selected && error && <p className="form-error" role="alert">{error}</p>}
      {result && (
        <div className="notice" role="status">
          <b>{result.message}</b>
          <p><Link to="/profile/programs">See programmes you qualify for</Link></p>
        </div>
      )}
    </>
  );
}
