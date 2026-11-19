import { useEffect } from "react";
import { Link } from "react-router-dom";
import { NAV } from "../data/content.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { CloseIcon } from "./Icons.jsx";

export default function Drawer({ onClose }) {
  const { user, signOut } = useAuth();
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="drawer-top">
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close menu" autoFocus>
            <CloseIcon />
          </button>
        </div>
        <div className="drawer-actions">
          {user ? (
            <>
              <Link className="btn lime" to={user.role === "user" ? "/profile" : "/admin"} onClick={onClose}>
                {user.role === "user" ? "My profile" : "Dashboard"}
              </Link>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  signOut();
                  onClose();
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link className="btn lime" to="/signin" onClick={onClose}>
                Sign in
              </Link>
              <Link className="btn ghost" to="/signup" onClick={onClose}>
                Sign up
              </Link>
            </>
          )}
        </div>
        <nav className="drawer-nav" aria-label="Menu">
          {NAV.map((item) =>
            item.children ? (
              <details key={item.label}>
                <summary>{item.label}</summary>
                <ul>
                  {item.children.map((c) => (
                    <li key={c.label}>
                      <Link to={c.href} onClick={onClose}>
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <Link key={item.label} className="drawer-link" to={item.href} onClick={onClose}>
                {item.label}
              </Link>
            )
          )}
        </nav>
      </aside>
    </div>
  );
}