/** A small block-print flower (buta), drawn here so the brand has its own motif. */
const buta = (color: string) => `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><g fill='${color}'><circle cx='24' cy='24' r='4'/><g><ellipse cx='24' cy='13' rx='3.4' ry='6'/><ellipse cx='24' cy='35' rx='3.4' ry='6'/><ellipse cx='13' cy='24' rx='6' ry='3.4'/><ellipse cx='35' cy='24' rx='6' ry='3.4'/></g><circle cx='15.5' cy='15.5' r='2.4'/><circle cx='32.5' cy='15.5' r='2.4'/><circle cx='15.5' cy='32.5' r='2.4'/><circle cx='32.5' cy='32.5' r='2.4'/><path d='M0 0l5 0L0 5zM48 0l-5 0 5 5zM0 48l5 0-5-5zM48 48l-5 0 5-5z'/></g></svg>`;

export const motifUrl = (color: string) => `url("data:image/svg+xml,${encodeURIComponent(buta(color))}")`;

export const MotifStrip = ({ color, background, height = 28, size = 28 }: { color: string; background?: string; height?: number; size?: number }) => (
  <div aria-hidden style={{ height, backgroundColor: background, backgroundImage: motifUrl(color), backgroundSize: `${size}px ${size}px`, backgroundRepeat: "repeat-x", backgroundPosition: "center" }} />
);

export const Buta = ({ className, color = "currentColor" }: { className?: string; color?: string }) => (
  <svg aria-hidden viewBox="0 0 48 48" className={className} fill={color}>
    <circle cx="24" cy="24" r="5" />
    <ellipse cx="24" cy="11" rx="4" ry="8" /><ellipse cx="24" cy="37" rx="4" ry="8" /><ellipse cx="11" cy="24" rx="8" ry="4" /><ellipse cx="37" cy="24" rx="8" ry="4" />
    <circle cx="13.5" cy="13.5" r="3.2" /><circle cx="34.5" cy="13.5" r="3.2" /><circle cx="13.5" cy="34.5" r="3.2" /><circle cx="34.5" cy="34.5" r="3.2" />
  </svg>
);
