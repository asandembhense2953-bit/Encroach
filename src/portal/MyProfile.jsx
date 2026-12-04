import { useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { parseSouthAfricanId } from "../auth/idNumber.js";
import { DEMO_PROFILE } from "../data/profile.js";
import Banner from "./Banner.jsx";
import Card from "./Card.jsx";
import { CapIcon, EditIcon, FileIcon, IdCardIcon, MailIcon, PhoneIcon, PinIcon, UserIcon } from "./PortalIcons.jsx";
import { formatDate, formatDateTime, formatId, initials } from "./utils.js";

const NOT_READY = "To change your details, use My details under your profile for now.";

// A list of label / value rows. A value can be one line or several (an address). `onEdit` adds an Edit button.
function Rows({ rows }) {
  return (
    <dl className="pt-rows">
      {rows.map(({ label, value, onEdit }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{Array.isArray(value) ? value.map((line) => <span key={line}>{line}</span>) : value}</dd>
          {onEdit && (
            <button type="button" className="pt-mini" onClick={onEdit} aria-label={`Edit ${label}`}>
              Edit
            </button>
          )}
        </div>
      ))}
    </dl>
  );
}

export default function MyProfile() {
  const { user } = useAuth();
  const [notice, setNotice] = useState("");
  const profile = DEMO_PROFILE;
  const edit = () => setNotice(NOT_READY);

  // Date of birth, gender and nationality are read from the ID number itself.
  const id = parseSouthAfricanId(profile.idNumber);
  const fromId = id.valid ? id : {};
  const nationality = fromId.citizenship === "South African citizen" ? "South African" : fromId.citizenship;

  const fullName = `${user.name} ${user.surname}`;
  const mobile = user.cellphone || profile.mobile;
  const town = user.province ? `${user.province}, South Africa` : profile.town;
  const residential = user.address ? user.address.split("\n").filter(Boolean) : profile.residential;
  const idNumber = formatId(profile.idNumber);

  return (
    <main className="pt-content">
      <Banner>
        <h1>
          My <span>Profile</span>
        </h1>
        <p>View and manage your personal information and application details.</p>
      </Banner>

      <div className="pt-grid">
        <p className="pt-notice">
          Your name, email, phone, address and province come from your account. The ID number, qualifications and status are sample details until the college database is connected.
        </p>
        {notice && (
          <p className="pt-notice" role="status">
            {notice}
          </p>
        )}

        <Card className="pt-c7" Icon={UserIcon} title="Profile Details">
          <div className="pt-details">
            <div className="pt-details-left">
              <span className="pt-avatar xl">{initials(user)}</span>
              <button type="button" className="pt-mini big" onClick={edit}>
                <EditIcon /> Change Details
              </button>
            </div>
            <div className="pt-details-right">
              <h3>{fullName}</h3>
              <p className="pt-role">Student Applicant</p>
              <p className="pt-line">
                <MailIcon /> {user.email}
              </p>
              <p className="pt-line">
                <PhoneIcon /> {mobile}
              </p>
              <p className="pt-line">
                <PinIcon /> {town}
              </p>
            </div>
          </div>
        </Card>

        <Card className="pt-c5" Icon={IdCardIcon} title="Personal Information">
          <Rows
            rows={[
              { label: "Full Name", value: fullName },
              { label: "Email Address", value: user.email },
              { label: "Phone Number", value: mobile },
              { label: "ID/Passport Number", value: idNumber },
              { label: "Date of Birth", value: fromId.dateOfBirth ? formatDate(fromId.dateOfBirth) : "—" },
              { label: "Gender", value: fromId.gender ?? "—" },
              { label: "Nationality", value: nationality ?? "—" },
            ]}
          />
        </Card>

        <Card className="pt-c4" Icon={PhoneIcon} title="Contact Information">
          <Rows
            rows={[
              { label: "Mobile Number", value: mobile, onEdit: edit },
              { label: "Alternate Number", value: profile.alternateNumber, onEdit: edit },
              { label: "Email Address", value: user.email, onEdit: edit },
            ]}
          />
        </Card>

        <Card
          className="pt-c4"
          Icon={PinIcon}
          title="Address Information"
          action={
            <button type="button" className="pt-mini" onClick={edit}>
              Edit
            </button>
          }
        >
          <Rows
            rows={[
              { label: "Residential Address", value: residential },
              { label: "Postal Address", value: profile.postal },
              { label: "Country", value: profile.country },
            ]}
          />
        </Card>

        <Card
          className="pt-c4"
          Icon={IdCardIcon}
          title="Identification Documents"
          action={
            <button type="button" className="pt-mini" onClick={() => setNotice("Documents will open here once they can be uploaded.")}>
              View
            </button>
          }
        >
          <Rows
            rows={[
              { label: "ID / Passport Number", value: idNumber },
              { label: "Document Type", value: profile.idDocumentType },
              { label: "Expiry Date", value: formatDate(profile.idExpiry) },
            ]}
          />
        </Card>

        <Card className="pt-c7" Icon={CapIcon} title="Qualifications (Additional Information)">
          <Rows rows={profile.qualifications} />
        </Card>

        <Card className="pt-c5" Icon={FileIcon} title="Application Status">
          <Rows
            rows={[
              { label: "Application Status", value: <span className="pt-pill">{profile.status.label}</span> },
              { label: "Last Updated", value: formatDateTime(profile.status.lastUpdated) },
            ]}
          />
        </Card>
      </div>
    </main>
  );
}