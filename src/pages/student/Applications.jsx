import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as api from "../../auth/api.js";
import { PROGRAM_TYPES, STATUS_LABELS, formatDate } from "../../data/portal.js";

export default function Applications() {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/applications/mine").then((d) => setList(d.applications)).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="form-error">{error}</p>;
  if (!list) return <p className="portal-loading">Loading...</p>;
  return (
    <>
      <h2>My applications</h2>
      {list.length === 0 && <p className="meta">You have not applied yet. See <Link to="/profile/programs">programmes for me</Link>.</p>}
      {list.map((a) => (
        <Link key={a.id} to={`/profile/applications/${a.id}`} className="card" style={{ display: "block", color: "inherit", textDecoration: "none" }}>
          <div className="row"><h3>{a.program_title}</h3><span className={`badge ${a.status}`}>{STATUS_LABELS[a.status]}</span></div>
          <p className="meta">{PROGRAM_TYPES[a.program_type]} · {a.program_province} · Applied {formatDate(a.created_at)}</p>
          {!a.documents_complete && a.status !== "rejected" && <p className="miss">Documents still needed</p>}
          {a.reject_reason && <p>Reason: {a.reject_reason}</p>}
        </Link>
      ))}
    </>
  );
}
