import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as api from "../../auth/api.js";
import { LEVELS, STATUS_LABELS, formatDate } from "../../data/portal.js";

export default function ApplicationReview() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.get(`/admin/applications/${id}`).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const decide = async (status) => {
    setError(""); setBusy(true);
    try {
      await api.patch(`/admin/applications/${id}/status`, { status, reason: status === "rejected" ? reason : undefined, comment: comment || undefined });
      setComment(""); setReason(""); await load();
    } catch (e) { setError(e.fields?.reason || e.message); } finally { setBusy(false); }
  };

  if (!data) return error ? <p className="form-error">{error}</p> : <p className="portal-loading">Loading...</p>;
  const { application: a, qualifications } = data;
  const decided = ["accepted", "rejected"].includes(a.status);

  return (
    <>
      <p><Link to="/admin/applications">← All applications</Link></p>
      <div className="card">
        <div className="row"><h2 style={{ margin: 0 }}>{a.user_name} {a.user_surname}</h2><span className={`badge ${a.status}`}>{STATUS_LABELS[a.status]}</span></div>
        <p>{a.program_title} · {a.program_province}</p>
        <p className="meta">{a.user_email} · {a.user_cellphone}</p>
        <p className="meta">ID number {a.id_number} · Course: {a.course} · Applicant's province: {a.province} · Applied {formatDate(a.created_at)}</p>
      </div>

      <h2>Qualifications</h2>
      <div className="card">
        {qualifications.length === 0 && <p className="meta">None confirmed.</p>}
        {qualifications.map((q, i) => <p key={i}>{LEVELS[q.qualification_level] || q.qualification_level} in {q.qualification_name}, {q.institution} (student no. {q.student_number})</p>)}
      </div>

      <h2>Documents</h2>
      <div className="card">
        {a.required_documents.map((d) => <p key={d.doc_type} className={d.uploaded ? "ok" : "miss"}>{d.label}: {d.uploaded ? "uploaded" : "missing"}</p>)}
        {a.documents.map((d) => <div className="doc-row" key={d.id}><span>{d.label}: {d.original_name}</span><button type="button" className="btn ghost sm" onClick={() => api.openDocument(d.id)}>View</button></div>)}
      </div>

      <h2>Decision</h2>
      {decided ? (
        <div className={`notice ${a.status === "rejected" ? "bad" : ""}`}>
          <b>{STATUS_LABELS[a.status]}</b>{a.reject_reason && <p>Reason: {a.reject_reason}</p>}{a.admin_comment && <p>Comment: {a.admin_comment}</p>}
          <p className="meta">The student was emailed. A final decision cannot be changed.</p>
        </div>
      ) : (
        <div className="card">
          <label htmlFor="comment">Comment to the student (optional)</label>
          <textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} />
          <label htmlFor="reason">Reason (required when rejecting)</label>
          <textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="row" style={{ justifyContent: "flex-start" }}>
            {a.status === "submitted" && <button className="btn ghost sm" disabled={busy} onClick={() => decide("under_review")}>Mark under review</button>}
            <button className="btn lime sm" disabled={busy} onClick={() => decide("accepted")}>Accept</button>
            <button className="btn ghost sm" disabled={busy} onClick={() => decide("rejected")}>Reject</button>
          </div>
        </div>
      )}

      <h2>History</h2>
      <ol className="timeline">
        {a.history.map((h, i) => <li key={i} className={h.status}><b>{STATUS_LABELS[h.status]}</b> <span className="meta">{formatDate(h.created_at)} · {h.changed_by_name}</span>{h.comment && <p>{h.comment}</p>}</li>)}
      </ol>
    </>
  );
}
