/* eslint-disable @next/next/no-img-element -- photos come from our own authenticated file route */
export function Avatar({
  src,
  name,
  className = "size-9 text-sm",
}: {
  src?: string | null;
  name: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  if (src) {
    return <img src={src} alt="" className={`${className} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span
      aria-hidden
      className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary`}
    >
      {initials}
    </span>
  );
}
