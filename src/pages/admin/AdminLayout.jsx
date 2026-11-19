import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";

export default function AdminLayout() {
  const { user } = useAuth();
  return (
    <main className="portal">
      <div className="portal-inner">
        <h1>Admin dashboard</h1>
        <p className="sub">{user.role === "super_admin" ? "Super admin" : "Admin"}: {user.name} {user.surname}</p>
        <nav className="tabs" aria-label="Admin">
          <NavLink end to="/admin">Dashboard</NavLink>
          <NavLink to="/admin/programs">Internships and learnerships</NavLink>
          <NavLink to="/admin/applications">Applications</NavLink>
          {user.role === "super_admin" && <NavLink to="/admin/admins">Admins</NavLink>}
        </nav>
        <Outlet />
      </div>
    </main>
  );
}
