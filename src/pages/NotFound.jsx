import { Link } from "react-router-dom";

// Shown for any address that does not exist.
export default function NotFound() {
  return (
    <section className="soon">
      <div className="soon-inner">
        <p className="eyebrow">ERROR 404</p>
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist or has moved.</p>
        <Link className="btn lime" to="/">
          Back to Home
        </Link>
      </div>
    </section>
  );
}
