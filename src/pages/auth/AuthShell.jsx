// The banner and card used by every sign in / sign up page.
export default function AuthShell({ eyebrow, title, intro, children, wide }) {
  return (
    <div className="contact auth">
      <section className="contact-hero">
        <div className="contact-wrap">
          <p className="contact-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {intro && <p className="contact-intro">{intro}</p>}
        </div>
      </section>
      <section className="contact-body">
        <div className="contact-wrap">
          <div className={wide ? "contact-card auth-card wide" : "contact-card auth-card"}>{children}</div>
        </div>
      </section>
    </div>
  );
}
