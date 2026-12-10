import clsx from "clsx";

/**
 * A Clara: um rostinho redondo, verde, que pisca e mexe a boca quando fala.
 * É a "personagem" do app (em vez de uma letra C dentro de um círculo).
 */
export function Clara({ size = 48, falando = false, className, titulo }: { size?: number; falando?: boolean; className?: string; titulo?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={clsx("clara-pisca shrink-0", falando && "clara-fala", className)}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      <circle cx="32" cy="32" r="31" fill="var(--clara)" />
      <path d="M12 22a22 22 0 0 1 16-13" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
      <circle cx="17" cy="38" r="4.5" fill="#ff8f7a" fillOpacity=".45" />
      <circle cx="47" cy="38" r="4.5" fill="#ff8f7a" fillOpacity=".45" />
      <rect className="clara-olho" x="21" y="24" width="5" height="9" rx="2.5" fill="#062a1a" />
      <rect className="clara-olho" x="38" y="24" width="5" height="9" rx="2.5" fill="#062a1a" />
      {falando ? (
        <ellipse className="clara-boca" cx="32" cy="42" rx="6" ry="4.5" fill="#062a1a" />
      ) : (
        <path d="M24.5 39.5q7.5 7 15 0" fill="none" stroke="#062a1a" strokeWidth="3.6" strokeLinecap="round" />
      )}
    </svg>
  );
}
