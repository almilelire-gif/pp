import { Link } from 'react-router';
import { PixelSprite } from '../../components/pixel/PixelSprite';
import { POKE_BALL, pokemonSprite, trainerSprite } from '../../components/pixel/sprites';
import { useLeague } from '../../data/LeagueProvider';
import { formatShortDate } from '../../lib/format';
import type { useLeagueSnapshot } from './useLeagueSnapshot';

type Snapshot = ReturnType<typeof useLeagueSnapshot>;

/**
 * La consola de la portada. Enseña, como en la presentación de un combate, al entrenador
 * que manda en el torneo (o al campeón, si ya terminó) junto a su Pokémon favorito,
 * con un cuadro de diálogo debajo que cuenta cómo va la cosa.
 */
export function Handheld({ snap }: { snap: Snapshot }) {
  const { playersById } = useLeague();
  const t = snap?.tournament;
  const name = (id: string) => playersById.get(id)?.name ?? '???';

  const leader = snap?.standings[0] ?? null;
  const featuredId = t?.status === 'finished' && t.winnerId ? t.winnerId : leader?.playerId ?? null;
  const featured = featuredId ? playersById.get(featuredId) ?? null : null;

  const lines: string[] = [];
  if (t && featured) {
    if (t.status === 'finished' && t.winnerId) {
      lines.push(`¡${featured.name} es el campeón!`);
      if (snap?.last) lines.push(`${snap.last.round}: ${name(snap.last.playerAId)} ${snap.last.scoreA}-${snap.last.scoreB} ${name(snap.last.playerBId)}`);
    } else if (leader) {
      // Empate a puntos en cabeza: se cuenta, que es lo interesante.
      const tied = snap!.standings.filter((r) => r.points === leader.points && r.diff === leader.diff).length > 1;
      lines.push(`${featured.name} ${tied ? 'comparte' : 'lidera'} con ${leader.points} ${leader.points === 1 ? 'punto' : 'puntos'}.`);
      if (t.nextMatchLabel && t.nextMatchAt) lines.push(`${t.nextMatchLabel}: ${formatShortDate(t.nextMatchAt)}.`);
      else if (t.nextMatchLabel) lines.push(`Se viene la ${t.nextMatchLabel}.`);
      else if (snap?.last) lines.push(`${snap.last.round}: ${name(snap.last.playerAId)} ${snap.last.scoreA}-${snap.last.scoreB} ${name(snap.last.playerBId)}`);
    }
  }

  const trainer = featured ? trainerSprite(featured.id) : null;
  const mon = featured?.favoritePokemon ? pokemonSprite(featured.favoritePokemon) : null;
  const monName = featured?.favoritePokemon?.trim() || '???';

  return (
    <aside className="handheld" aria-label="Estado del torneo actual">
      <div className="handheld__screen" data-on={snap ? '' : undefined}>
        {snap && t ? (
          <div className="lcd">
            <p className="lcd__row lcd__head" style={{ ['--l' as string]: 0 }}>
              <span>{t.name}</span>
              <span className="lcd__status">{t.status === 'live' ? 'EN JUEGO' : 'FINAL'}</span>
            </p>

            {featured && trainer ? (
              <>
                <div
                  className="lcd__stage"
                  role="img"
                  aria-label={`${featured.name}${featured.favoritePokemon ? ` con su Pokémon favorito, ${featured.favoritePokemon}` : ''}`}
                >
                  <div className="lcd__actor lcd__actor--trainer">
                    <PixelSprite sprite={trainer} scale={2} />
                    <span className="lcd__name" aria-hidden="true">{featured.name}</span>
                  </div>
                  <div className={`lcd__actor lcd__actor--mon${mon?.idle === 'sleep' ? ' is-sleepy' : ''}`}>
                    {mon?.idle === 'sleep' && (
                      <span className="lcd__zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>
                    )}
                    <PixelSprite sprite={mon ?? POKE_BALL} scale={mon?.scale ?? 2} className="lcd__mon" />
                    <span className="lcd__name" aria-hidden="true">{monName}</span>
                  </div>
                </div>
                <div className="lcd__dialog">
                  {lines.map((line, i) => (
                    <p key={line} className="lcd__line" style={{ ['--l' as string]: i }}>{line}</p>
                  ))}
                  <span className="lcd__cursor" aria-hidden="true" />
                </div>
              </>
            ) : (
              <p className="lcd__row" style={{ ['--l' as string]: 1 }}>
                <span className="lcd__label">Aún sin combates</span>
              </p>
            )}
          </div>
        ) : (
          <p className="lcd lcd--boot">Cargando…</p>
        )}
      </div>
      <div className="handheld__controls" aria-hidden="true">
        <span className="handheld__dpad" />
        <span className="handheld__ab"><i /><i /></span>
      </div>
      {t && (
        <Link to={`/torneos/${t.id}`} className="handheld__link">
          Ver la {t.name}
        </Link>
      )}
    </aside>
  );
}
