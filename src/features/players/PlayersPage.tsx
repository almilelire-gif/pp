import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { PixelSprite } from '../../components/pixel/PixelSprite';
import { trainerSprite } from '../../components/pixel/sprites';
import { EmptyState, Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { tournamentStandings } from '../../data/standings';
import { ofTournament } from '../../lib/format';

/** Los entrenadores de la liga, en el orden del torneo actual. */
export default function PlayersPage() {
  const { players, matches, currentTournament: t, ready } = useLeague();
  const rows = t ? tournamentStandings(t, matches, players) : [];
  const rank = new Map(rows.map((r) => [r.playerId, r]));
  const ordered = [...players].sort(
    (a, b) => (rank.get(a.id)?.rank ?? 99) - (rank.get(b.id)?.rank ?? 99) || a.name.localeCompare(b.name, 'es'),
  );

  return (
    <>
      <PageHeader
        title="Entrenadores"
        lead={t ? `Quién es quién en la liga, en el orden ${ofTournament(t.name)}.` : 'Quién es quién en la liga.'}
        biome="meadow"
        seed={18}
      />
      <section className="container section-pad">
        {!ready.players ? (
          <div className="panel table-skeleton"><Skeleton lines={5} /></div>
        ) : !players.length ? (
          <EmptyState title="Aún no hay entrenadores">Se añaden desde Administración.</EmptyState>
        ) : (
          <ul className="trainers">
            {ordered.map((p) => {
              const r = rank.get(p.id);
              return (
                <li key={p.id}>
                  <Link to={`/entrenadores/${p.id}`} className="trainer-card" style={{ ['--trainer' as string]: p.color }}>
                    <span className="trainer-card__screen">
                      <PixelSprite sprite={trainerSprite(p.id)} scale={2} />
                    </span>
                    <span className="trainer-card__body">
                      <span className="trainer-card__name">{p.name}</span>
                      <span className="trainer-card__meta">
                        {p.favoritePokemon ? `Con ${p.favoritePokemon}` : 'Sin Pokémon favorito aún'}
                      </span>
                      {r && t && (
                        <span className="trainer-card__rank">
                          {r.rank}º con {r.points} {r.points === 1 ? 'punto' : 'puntos'}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
