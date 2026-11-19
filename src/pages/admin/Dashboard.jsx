import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as api from "../../auth/api.js";
import { STATUS_LABELS, formatDate } from "../../data/portal.js";

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/admin/stats").then(setS).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="form-error">{error}</p>;
  if (!s) return <p className="portal-loading">Loading...</p>;
  const Stat = ({ n, label }) => <div className="stat"><b>{n}</b><span>{label}</span></div>;
  return (
    <>
      <h2>Applications</h2>
      <div className="stats">
        <Stat n={s.applications.total} label="Total" />
        <Stat n={s.applications.submitted} label="New" />
        <Stat n={s.applications.under_review} label="Under review" />
        <Stat n={s.applications.accepted} label="Accepted" />
        <Stat n={s.applications.rejected} label="Rejected" />
      </div>
      <h2>Programmes and users</h2>
      <div className="stats">
        <Stat n={s.programs.open_programs} label="Open programmes" />
        <Stat n={s.programs.draft} label="Drafts" />
        <Stat n={s.programs.closed} label="Closed" />
        <Stat n={s.users.total} label="Registered users" />
      </div>
      <h2>Latest applications</h2>
      <div className="table-wrap card">
        <table className="t">
          <thead><tr><th>Applicant</th><th>Programme</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {s.recent_applications.map((a) => (
              <tr key={a.id}><td><Link to={`/admin/applications/${a.id}`}>{a.applicant}</Link></td><td>{a.program_title}</td>
                <td><span className={`badge ${a.status}`}>{STATUS_LABELS[a.status]}</span></td><td>{formatDate(a.created_at)}</td></tr>
            ))}
            {s.recent_applications.length === 0 && <tr><td colSpan="4" className="meta">No applications yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
