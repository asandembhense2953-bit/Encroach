import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import * as api from "../../auth/api.js";
import { PROGRAM_TYPES, STATUS_LABELS, formatDate } from "../../data/portal.js";

function Upload({ id, docType, onUploaded }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!file) return setError("Choose a file first.");
    setBusy(true); setError("");
    const form = new FormData();
    form.append("doc_type", docType); // must come before the file
    form.append("file", file);
    try { await api.request("POST", `/applications/${id}/documents`, { form }); setFile(null); onUploaded(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  return (
    <div>
      <input type="file" accept=".pdf,.jpg,.jpeg,.png" aria-label="Choose file" onChange={(e) => setFile(e.target.files[0] || null)} />
      <button type="button" className="btn lime sm" onClick={send} disabled={busy}>{busy ? "Uploading..." : "Upload"}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

export default function ApplicationDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [a, setA] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api.get(`/applications/${id}`).then((d) => setA(d.application)).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  if (error) return <p className="form-error">{error}</p>;
  if (!a) return <p className="portal-loading">Loading...</p>;
  const decided = ["accepted", "rejected"].includes(a.status);
  const optional = ["qualification_certificate", "other"];

  return (
    <>
      <p><Link to="/profile/applications">← All applications</Link></p>
      {location.state?.message && <p className="notice" role="status">{location.state.message}</p>}
      <div className="card">
        <div className="row"><h2 style={{ margin: 0 }}>{a.program_title}</h2><span className={`badge ${a.status}`}>{STATUS_LABELS[a.status]}</span></div>
        <p className="meta">{PROGRAM_TYPES[a.program_type]} · {a.program_province} · Applied {formatDate(a.created_at)}</p>
        <p className="meta">ID number {a.id_number} · Course: {a.course} · Your province: {a.province}</p>
      </div>

      {a.status === "rejected" && <div className="notice bad"><b>Your application was not successful.</b><p>Reason: {a.reject_reason}</p>{a.admin_comment && <p>Comment: {a.admin_comment}</p>}</div>}
      {a.status === "accepted" && <div className="notice"><b>Congratulations, your application was accepted.</b>{a.admin_comment && <p>Comment: {a.admin_comment}</p>}</div>}
      {a.status === "under_review" && a.admin_comment && <div className="notice warn"><b>Comment from the admin</b><p>{a.admin_comment}</p></div>}

      <h2>Progress</h2>
      <ol className="timeline">
        {a.history.map((h, i) => (
          <li key={i} className={h.status}>
            <b>{STATUS_LABELS[h.status]}</b> <span className="meta">{formatDate(h.created_at)}</span>
            {h.comment && <p>{h.comment}</p>}
          </li>
        ))}
      </ol>

      <h2>Supporting documents</h2>
      {!a.documents_complete && !decided && <p className="notice warn">Your application cannot be accepted until the required documents are uploaded. PDF, JPG or PNG, up to 5 MB.</p>}
      <div className="card">
        {a.required_documents.map((d) => {
          const docs = a.documents.filter((x) => x.doc_type === d.doc_type);
          return (
            <div className="doc-row" key={d.doc_type}>
              <div>
                <b>{d.label}</b> <span className={d.uploaded ? "ok" : "miss"}>{d.uploaded ? "Uploaded" : "Required"}</span>
                {docs.map((x) => <div key={x.id}><button type="button" className="link-btn" onClick={() => api.openDocument(x.id)}>{x.original_name}</button></div>)}
              </div>
              {!decided && <Upload id={a.id} docType={d.doc_type} onUploaded={load} />}
            </div>
          );
        })}
        {optional.map((t) => {
          const docs = a.documents.filter((x) => x.doc_type === t);
          if (decided && !docs.length) return null;
          return (
            <div className="doc-row" key={t}>
              <div>
                <b>{t === "other" ? "Other supporting document (optional)" : "Qualification certificate (optional)"}</b>
                {docs.map((x) => <div key={x.id}><button type="button" className="link-btn" onClick={() => api.openDocument(x.id)}>{x.original_name}</button></div>)}
              </div>
              {!decided && <Upload id={a.id} docType={t} onUploaded={load} />}
            </div>
          );
        })}
      </div>
    </>
  );
}
