/* eslint-disable @next/next/no-img-element -- the logo can be replaced in System Settings, so its size is not known at build time */

/** The system logo. `src` and `alt` come from the system settings (see getBranding). Set the height with className. */
export function Logo({ src, alt, className = "h-12" }: { src: string; alt: string; className?: string }) {
  return <img src={src} alt={alt} className={`w-auto object-contain ${className}`} />;
}
