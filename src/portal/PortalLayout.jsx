import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { Chevron, Logo } from "../components/Icons.jsx";
import { FileIcon, FolderIcon, HomeIcon, LogoutIcon, UserIcon } from "./PortalIcons.jsx";
import { initials } from "./utils.js";

const LINKS = [
  { to: "/dashboard", label: "Dashboard", Icon: HomeIcon, end: true },
  { to: "/dashboard/application", label: "My Application", Icon: FileIcon },
  { to: "/dashboard/documents", label: "Documents", Icon: FolderIcon },
  { to: "/dashboard/profile", label: "My Profile", Icon: UserIcon },
];

// The signed-in area: sidebar + top bar, with the current page in the middle.
export default function PortalLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const leave = async () => {
    await signOut();
    navigate("/signin", { replace: true });
  };

  return (
    <div className="pt">
      <aside className="pt-side">
        <div className="pt-brand">
          <Logo />
          <span className="pt-brand-name">ENCROACH</span>
          <span className="pt-brand-tag">Business Solutions and Projects</span>
        </div>

        <nav className="pt-nav" aria-label="Portal">
          {LINKS.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `pt-link${isActive ? " active" : ""}`}>
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>

        <button type="button" className="pt-out" onClick={leave}>
          <LogoutIcon className="pt-out-icon" />
          Sign Out
        </button>
      </aside>

      <div className="pt-main">
        <header className="pt-top">
          <p className="pt-top-title">Application Portal</p>
          <div className="pt-user">
            <span className="pt-avatar sm">{initials(user)}</span>
            <span className="pt-user-name">
              {user.name} {user.surname}
            </span>
            <Chevron />
          </div>
        </header>
        <Outlet />
      </div>
    </div>
  );
}