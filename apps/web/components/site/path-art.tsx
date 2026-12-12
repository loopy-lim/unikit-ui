const drawings = [
  <g key="button">
    <rect x="9" y="20" width="76" height="36" rx="9" />
    <rect x="9" y="15" width="76" height="36" rx="9" fill="var(--color-background)" />
    <path d="M22 33h9m-4.5-4.5v9M39 33h27" strokeWidth="3" />
    <path
      d="M58 41l5 30 7-9 7 10 6-4-7-10 11-2Z"
      fill="currentColor"
      stroke="var(--color-background)"
      strokeWidth="2"
    />
  </g>,
  <g key="layout">
    <rect x="9" y="12" width="78" height="57" rx="6" />
    <path d="M9 24h78M29 24v45M16 18h1m5 0h1m5 0h1M15 32h8m-8 6h8m-8 6h5" />
    <rect x="36" y="31" width="44" height="14" rx="2" fill="currentColor" fillOpacity=".13" />
    <path d="M36 51h20v11H36zM62 51h18v11H62z" />
  </g>,
  <g key="api">
    <path d="M57 12h10l12 12v44H22V12h35Zm9 0v13h13M28 73h56V31" />
    <path d="m42 33-10 9 10 9m16-18 10 9-10 9m-5-21-6 24" strokeWidth="2.5" />
  </g>,
];

export function PathArt({ index }: { index: number }) {
  return (
    <svg
      aria-hidden="true"
      className="path-art"
      viewBox="0 0 96 84"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawings[index]}
    </svg>
  );
}
