import type { Match } from '../../data/types';

/** Marcador con tipografía de pantalla portátil; el ganador queda resaltado. */
export function Score({ match, size = 'm' }: { match: Match; size?: 's' | 'm' | 'l' }) {
  const aWon = match.winnerId === match.playerAId;
  return (
    <span className={`score score--${size}`} aria-label={`${match.scoreA} a ${match.scoreB}`}>
      <span className={aWon ? 'score__win' : 'score__lose'}>{match.scoreA}</span>
      <span className="score__sep" aria-hidden="true">:</span>
      <span className={aWon ? 'score__lose' : 'score__win'}>{match.scoreB}</span>
    </span>
  );
}

export function FormDots({ form }: { form: ('V' | 'D')[] }) {
  return (
    <span className="form-dots" role="img" aria-label={`Últimos resultados: ${form.map((f) => (f === 'V' ? 'victoria' : 'derrota')).join(', ')}`}>
      {form.map((f, i) => (
        <span key={i} className={`form-dots__dot form-dots__dot--${f === 'V' ? 'win' : 'loss'}`} aria-hidden="true">
          {f}
        </span>
      ))}
    </span>
  );
}
