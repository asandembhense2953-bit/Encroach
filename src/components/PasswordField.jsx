import { useId, useState } from "react";

// Score from 0 (empty) to 4 (strong). Export it so the form can block weak passwords.
export function passwordScore(pw) {
  if (!pw) return 0;
  let points = 0;
  if (pw.length >= 8) points++;
  if (pw.length >= 12) points++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) points++;
  if (/\d/.test(pw)) points++;
  if (/[^A-Za-z0-9]/.test(pw)) points++;
  if (pw.length < 8) return Math.min(points, 1); // too short is always weak
  return Math.max(1, Math.min(points - 1, 4));
}

const LEVELS = [
  { label: "", tone: "none" },
  { label: "Weak", tone: "weak" },
  { label: "Fair", tone: "fair" },
  { label: "Good", tone: "good" },
  { label: "Strong", tone: "strong" },
];

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const EyeIcon = () => (
  <svg {...iconProps}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const EyeOffIcon = () => (
  <svg {...iconProps}>
    <path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
);

export default function PasswordField({
  label = "Password",
  id: providedId,
  value,
  onChange,
  name = "password",
  autoComplete = "new-password",
  showStrength = false,
  required = true,
  autoFocus = false,
  ariaInvalid,
  ariaDescribedby,
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const [visible, setVisible] = useState(false);
  const score = passwordScore(value);
  const level = LEVELS[score];
  const describedby = [
    ariaDescribedby,
    showStrength ? `${id}-strength` : undefined,
  ].filter(Boolean).join(" ") || undefined;

  return (
    <div className="pw-field">
      {label && <label htmlFor={id}>{label}</label>}

      <div className="pw-wrap">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          autoFocus={autoFocus}
          aria-invalid={ariaInvalid}
          aria-describedby={describedby}
        />
        <button
          type="button"
          className="pw-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>

      {showStrength && (
        <div id={`${id}-strength`} className={`pw-strength ${level.tone}`} aria-live="polite">
          <div className="pw-meter" aria-hidden="true">
            <i style={{ "--level": score }} />
          </div>
          <p className="pw-label">
            {level.label
              ? `${level.label} password`
              : "Use 8+ characters with upper and lower case, a number and a symbol."}
            {score > 0 && score < 3 && " Add length, capitals, numbers or symbols."}
          </p>
        </div>
      )}
    </div>
  );
}