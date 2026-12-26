/**
 * The logo: four rungs a whole step apart, which spells 1, 2, 3, ♯4. The blue top rung is
 * the raised fourth. Eight units are a whole step, so a half step is four.
 * The same drawing is used in app/icon.svg.
 */
export default function Logo({ raised }: { raised?: boolean }) {
  return (
    <svg className="mark" viewBox="0 0 20 32" aria-hidden="true" data-raised={raised || undefined}>
      <path d="M0 0h4v32H0zM16 0h4v32h-4zM4 10h12v4H4zM4 18h12v4H4z" fill="currentColor" />
      <path d="M4 26h12v4H4z" fill="var(--home)" />
      <path className="mark-fourth" d="M4 2h12v4H4z" fill="var(--signature)" />
    </svg>
  );
}
