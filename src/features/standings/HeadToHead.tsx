import { Avatar } from '../../components/ui/Avatar';
import { useLeague } from '../../data/LeagueProvider';
import type { Match } from '../../data/types';

/**
 * Cara a cara: cada casilla son las partidas que la fila le ganó a la columna, y las que
 * perdió, en los combates registrados del torneo. El resumen arrastrado no tiene este detalle.
 */
export function HeadToHead({ playerIds, matches }: { playerIds: string[]; matches: Match[] }) {
  const { playersById } = useLeague();
  const cell = new Map<string, { f: number; a: number; n: number }>();
  for (const m of matches) {
    for (const [me, rival, f, a] of [
      [m.playerAId, m.playerBId, m.scoreA, m.scoreB],
      [m.playerBId, m.playerAId, m.scoreB, m.scoreA],
    ] as const) {
      const k = `${me}|${rival}`;
      const c = cell.get(k) ?? { f: 0, a: 0, n: 0 };
      cell.set(k, { f: c.f + f, a: c.a + a, n: c.n + 1 });
    }
  }
  const name = (id: string) => playersById.get(id)?.name ?? '?';

  return (
    <div className="h2h-grid" style={{ ['--n' as string]: playerIds.length }}>
      <table>
        <caption className="sr-only">Partidas ganadas y perdidas de cada entrenador (fila) contra cada rival (columna)</caption>
        <thead>
          <tr>
            <td />
            {playerIds.map((id) => (
              <th key={id} scope="col" title={name(id)}>
                <Avatar player={playersById.get(id)} size="s" />
                <span className="sr-only">{name(id)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {playerIds.map((row) => (
            <tr key={row}>
              <th scope="row">
                <span className="h2h-grid__who">
                  <Avatar player={playersById.get(row)} size="s" />
                  <span className="h2h-grid__name">{name(row)}</span>
                </span>
              </th>
              {playerIds.map((col) => {
                if (row === col) return <td key={col} className="h2h-grid__self" aria-label="—" />;
                const c = cell.get(`${row}|${col}`);
                const tone = !c ? '' : c.f > c.a ? ' is-win' : c.f < c.a ? ' is-loss' : ' is-even';
                return (
                  <td
                    key={col}
                    className={`h2h-grid__cell${tone}`}
                    title={c ? `${name(row)} contra ${name(col)}: ${c.f}-${c.a} en ${c.n} ${c.n === 1 ? 'combate' : 'combates'}` : `${name(row)} y ${name(col)} aún no se han enfrentado`}
                  >
                    {c ? `${c.f}-${c.a}` : '·'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
