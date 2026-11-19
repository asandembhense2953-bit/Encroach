import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";

export default function ProfileLayout() {
  const { user } = useAuth();
  return (
    <main className="portal">
      <div className="portal-inner">
        <h1>Hello, {user.name}</h1>
        <p className="sub">Your profile, institutions, programmes and applications.</p>
        <nav className="tabs" aria-label="Profile">
          <NavLink end to="/profile">My details</NavLink>
          <NavLink to="/profile/institutions">Institutions</NavLink>
          <NavLink to="/profile/programs">Programmes for me</NavLink>
          <NavLink to="/profile/applications">My applications</NavLink>
        </nav>
        <Outlet />
      </div>
    </main>
  );
}
