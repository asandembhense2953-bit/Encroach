import { AlertIcon } from "../../components/Icons.jsx";

// One label + input + error message, styled like the contact form.
export default function Field({ id, label, error, hint, wide, children }) {
  return (
    <div className={wide ? "field wide" : "field"}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <p className="field-hint">{hint}</p>}
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          <AlertIcon />
          {error}
        </p>
      )}
    </div>
  );
}
