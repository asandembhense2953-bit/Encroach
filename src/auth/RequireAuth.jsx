import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

// Keeps signed-out visitors out. Pass roles={["admin","super_admin"]} to also limit by role.
// Everyone with a temporary password is sent to change it first.
export default function RequireAuth({ children, roles }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="portal-loading">Loading...</p>;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword && location.pathname !== "/change-password") return <Navigate to="/change-password" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === "user" ? "/profile" : "/admin"} replace />;
  }
  return children;
}
