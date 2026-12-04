// The picture strip at the top of every portal page. Swap the image for any file in /public.
const IMAGE = `${import.meta.env.BASE_URL}about/hero.webp`;

export default function Banner({ children }) {
  return (
    <div className="pt-banner" style={{ backgroundImage: `url(${IMAGE})` }}>
      <div className="pt-welcome">{children}</div>
    </div>
  );
}