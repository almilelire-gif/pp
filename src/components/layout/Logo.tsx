import { LEAGUE } from '../../config/league';

/** Mata de hierba alta en píxeles: la marca de la liga. */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="9" width="11" height="2" fill="#2C6233" />
      <rect x="1" y="4" width="1" height="5" fill="#4E9F48" />
      <rect x="2" y="2" width="1" height="7" fill="#6CB85A" />
      <rect x="4" y="5" width="1" height="4" fill="#4E9F48" />
      <rect x="5" y="1" width="1" height="8" fill="#8BCB63" />
      <rect x="6" y="3" width="1" height="6" fill="#4E9F48" />
      <rect x="8" y="2" width="1" height="7" fill="#6CB85A" />
      <rect x="9" y="5" width="1" height="4" fill="#4E9F48" />
      <rect x="7" y="0" width="1" height="2" fill="#F5C33B" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo__text">{LEAGUE.shortName}</span>
    </span>
  );
}
