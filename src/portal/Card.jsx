// The card used all over the portal: an icon, a title and a body. `action` sits at the right of the header.
export default function Card({ className = "", Icon, title, action, children }) {
  return (
    <section className={`pt-card ${className}`}>
      <header className="pt-card-head">
        <Icon className="pt-card-icon" />
        <h2>{title}</h2>
        {action}
      </header>
      <div className="pt-card-body">{children}</div>
    </section>
  );
}