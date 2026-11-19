import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as api from "../../auth/api.js";
import { STATUS_LABELS, formatDate } from "../../data/portal.js";

export default function Applications() {
  const [filters, setFilters] = useState({ status: "", q: "" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page }).toString();
    const t = setTimeout(() => api.get(`/admin/applications?${qs}`).then(setData).catch((e) => setError(e.message)), 200);
    return () => clearTimeout(t);
  }, [filters, page]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  return (
    <>
      <h2>Applications</h2>
      <div className="filters">
        <input placeholder="Search name or email" aria-label="Search" value={filters.q} onChange={(e) => { setPage(1); setFilters({ ...filters, q: e.target.value }); }} />
        <select aria-label="Status" value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }); }}>
          <option value="">All statuses</option>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {error && <p className="form-error">{error}</p>}
      {!data ? <p className="portal-loading">Loading...</p> : (
        <div className="table-wrap card">
          <table className="t">
            <thead><tr><th>Applicant</th><th>Programme</th><th>Province</th><th>Documents</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {data.applications.map((a) => (
                <tr key={a.id}><td><Link to={`/admin/applications/${a.id}`}>{a.applicant}</Link><div className="meta">{a.email}</div></td><td>{a.program_title}</td><td>{a.province}</td>
                  <td className={a.documents_complete ? "ok" : "miss"}>{a.documents_complete ? "Complete" : `${a.mandatory_uploaded}/2`}</td>
                  <td><span className={`badge ${a.status}`}>{STATUS_LABELS[a.status]}</span></td><td>{formatDate(a.created_at)}</td></tr>
              ))}
              {data.applications.length === 0 && <tr><td colSpan="6" className="meta">No applications found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <div className="pager">
        <button className="btn ghost sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="meta">Page {page} of {pages}</span>
        <button className="btn ghost sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </>
  );
}
