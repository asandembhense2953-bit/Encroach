// Stand-in for the portal pages that are not built yet.
export default function PortalPlaceholder({ title }) {
  return (
    <main className="pt-content pt-simple">
      <h1>{title}</h1>
      <p>This page is coming soon.</p>
    </main>
  );
}