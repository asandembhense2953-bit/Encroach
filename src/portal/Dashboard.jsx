import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { DEMO_APPLICATION, STAGES } from "../data/application.js";
import Banner from "./Banner.jsx";
import Card from "./Card.jsx";
import { AlertIcon, ArrowIcon, BriefcaseIcon, CapIcon, ChartIcon, CheckIcon, FolderIcon, LockIcon, UserIcon } from "./PortalIcons.jsx";
import { initials } from "./utils.js";

function stepState(index, current) {
  const number = index + 1;
  if (number < current) return "done";
  return number === current ? "current" : "todo";
}

export default function Dashboard() {
  const { user } = useAuth();
  const app = DEMO_APPLICATION;

  const total = app.documents.length;
  const uploaded = app.documents.filter((d) => d.uploaded).length;
  const missing = total - uploaded;
  const percent = Math.round((uploaded / total) * 100);

  return (
    <main className="pt-content">
      <Banner>
        <h1>
          Welcome back, <span>{user.name}!</span>
        </h1>
        <p>Complete your profile and finish your application to unlock all features.</p>
      </Banner>

      <div className="pt-grid">
        <Card
          className="pt-progress"
          Icon={ChartIcon}
          title="Application Progress"
          action={
            app.locked && (
              <span className="pt-badge">
                <LockIcon /> Application Locked
              </span>
            )
          }
        >
          <div className="pt-progress-body">
            <ol className="pt-steps">
              {STAGES.map((label, i) => {
                const state = stepState(i, app.stage);
                return (
                  <li key={label} className={`pt-step ${state}`} aria-current={state === "current" ? "step" : undefined}>
                    <span className="pt-dot">{state === "done" ? <CheckIcon /> : i + 1}</span>
                    <span className="pt-step-label">{label}</span>
                  </li>
                );
              })}
            </ol>

            {app.locked && (
              <div className="pt-lock">
                <span className="pt-lock-icon">
                  <LockIcon />
                </span>
                <p>Complete your profile to unlock your application.</p>
                <Link className="pt-btn lime" to="/dashboard/profile">
                  Go to My Profile <ArrowIcon />
                </Link>
              </div>
            )}
          </div>
        </Card>

        <Card className="pt-app" Icon={BriefcaseIcon} title="Your Application">
          <div className="pt-app-type">
            <span className="pt-app-icon">
              <CapIcon />
            </span>
            <strong>{app.type}</strong>
          </div>
          <dl className="pt-meta">
            <div>
              <dt>Intake Year</dt>
              <dd className="lime">{app.intakeYear}</dd>
            </div>
            <div>
              <dt>Reference Number</dt>
              <dd>{app.reference}</dd>
            </div>
          </dl>
        </Card>

        <Card className="pt-docs" Icon={FolderIcon} title="Required Documents">
          <div className="pt-docs-body">
            <div className="pt-ring" style={{ "--pct": percent }} role="img" aria-label={`${percent} percent of documents uploaded`}>
              <span>{percent}%</span>
            </div>
            <div className="pt-docs-info">
              <p className="pt-docs-count">
                <b>{uploaded}</b> of <b>{total}</b> Documents Uploaded
              </p>
              <div className="pt-bar" style={{ "--pct": percent }}>
                <i />
              </div>
              {missing > 0 && (
                <p className="pt-missing">
                  <AlertIcon /> {missing} {missing === 1 ? "document is" : "documents are"} missing
                </p>
              )}
              <Link className="pt-btn outline" to="/dashboard/documents">
                Upload Documents <ArrowIcon />
              </Link>
            </div>
          </div>
        </Card>

        <Card className="pt-profile" Icon={UserIcon} title="Your Profile">
          <div className="pt-profile-who">
            <span className="pt-avatar">{initials(user)}</span>
            <div>
              <strong>
                {user.name} {user.surname}
              </strong>
              <p>Student Applicant</p>
            </div>
          </div>
          <Link className="pt-btn outline block" to="/dashboard/profile">
            View Profile <ArrowIcon />
          </Link>
        </Card>
      </div>
    </main>
  );
}