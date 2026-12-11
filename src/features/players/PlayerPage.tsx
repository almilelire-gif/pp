import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { GbStage } from '../../components/pixel/GbStage';
import { PROFILE_FX, lineLang, profileLine } from '../../components/pixel/profileFx';
import { Avatar } from '../../components/ui/Avatar';
import { Medal } from '../../components/ui/Medal';
import { medalFor, medalsOf } from '../../components/pixel/medals';
import { Score } from '../../components/ui/Score';
import { EmptyState, Loading } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { playerProfile } from '../../data/profile';
import { formatPercent, formatShortDate } from '../../lib/format';
import { ProfileEditor } from './ProfileEditor';

export default function PlayerPage() {
  const { id } = useParams();
  const { players, playersById, tournaments, tournamentsById, matches, currentTournament, ready, user } = useLeague();
  const p = id ? playersById.get(id) : undefined;
  const profile = useMemo(
    () => (p ? playerProfile(p.id, currentTournament, tournaments, matches, players) : null),
    [p, currentTournament, tournaments, matches, players],
  );
  const [editing, setEditing] = useState(false);

  if (!ready.players || !ready.matches) return <div className="page-loading"><Loading /></div>;
  if (!p || !profile) {
    return (
      <>
        <PageHeader title="No encontramos a ese entrenador" seed={18} />
        <section className="container narrow section-pad">
          <EmptyState title="Puede que haya cambiado de nombre" action={<Link to="/entrenadores" className="btn btn--primary">Ver entrenadores</Link>} />
        </section>
      </>
    );
  }

  const { history: h, current: c } = profile;
  const name = (pid: string) => playersById.get(pid)?.name ?? '?';
  // Cada uno puede retocar su propia ficha; un admin, cualquiera.
  const say = profileLine(p);
  const medals = medalsOf(p.id, tournaments);
  const canEdit = Boolean(user?.member && (user.member.playerId === p.id || user.member.role === 'admin'));

  return (
    <>
      <PageHeader title={p.name} biome="meadow" seed={18 + p.name.length}>
        {canEdit && (
          <button type="button" className="btn btn--glass" onClick={() => setEditing(true)}>Editar mi ficha</button>
        )}
      </PageHeader>
      <section className="container section-pad profile">
        <div className="profile__top">
          <div className="profile__screen">
            <div className="lcd lcd--profile">
              {say && (
                <p className="lcd__say">
                  <span className="sr-only">{p.name} dice: </span>
                  <span dir="auto" lang={lineLang(say)}>{say}</span>
                </p>
              )}
              {medals[0] && (
                <span className="lcd__medal">
                  <Medal tournament={medals[0]} size="m" label={`${p.name} lleva la ${medalFor(medals[0]).name}`} />
                </span>
              )}
              <GbStage player={p} scale={2} animate={false} fx={PROFILE_FX[p.id]?.fx} />
            </div>
          </div>

          <dl className="profile__stats">
            {c && currentTournament && (
              <div className="profile__stat profile__stat--wide">
                <dt>{currentTournament.name}</dt>
                <dd>
                  <span className="profile__big">{c.rank}º</span> con {c.points} {c.points === 1 ? 'punto' : 'puntos'} en {c.matchdays}{' '}
                  {c.matchdays === 1 ? 'jornada' : 'jornadas'}, con diferencia de {c.diff > 0 ? `+${c.diff}` : c.diff < 0 ? `−${-c.diff}` : '0'}
                </dd>
              </div>
            )}
            <div className="profile__stat">
              <dt>Títulos</dt>
              <dd className="profile__big">{profile.titles.length}</dd>
            </div>
            <div className="profile__stat">
              <dt>Torneos</dt>
              <dd className="profile__big">{h?.tournaments ?? 0}</dd>
            </div>
            <div className="profile__stat">
              <dt>Partidas ganadas</dt>
              <dd>
                <span className="profile__big">{h ? formatPercent(h.winRate) : '–'}</span>
                {h && <span className="muted"> {h.gamesFor} de {h.gamesFor + h.gamesAgainst}</span>}
              </dd>
            </div>
            <div className="profile__stat">
              <dt>Pokémon favorito</dt>
              <dd>{p.favoritePokemon || 'Sin elegir'}</dd>
            </div>
          </dl>
        </div>

        {medals.length > 0 && (
          <section className="medals" aria-labelledby="medals-title">
            <h2 id="medals-title" className="profile__h">Medallas</h2>
            <ul className="medals__list">
              {medals.map((t) => (
                <li key={t.id} className="medals__item">
                  <Medal tournament={t} size="m" />
                  <span className="medals__text">
                    <span className="medals__name">{medalFor(t).name}</span>
                    <Link to={`/torneos/${t.id}`} className="medals__from">Campeón de la {t.name}</Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="profile__grid">
          <section className="panel profile__panel" aria-labelledby="rivals-title">
            <h2 id="rivals-title" className="profile__h">Contra cada rival</h2>
            {profile.rivals.length ? (
              <>
                {(profile.favoriteVictim || profile.nemesis) && (
                  <p className="profile__rivals-note">
                    {profile.favoriteVictim && <>Se le da mejor contra <strong>{name(profile.favoriteVictim.rivalId)}</strong>. </>}
                    {profile.nemesis && <>Le cuesta más contra <strong>{name(profile.nemesis.rivalId)}</strong>.</>}
                  </p>
                )}
                <ul className="rivals">
                  {profile.rivals.map((r) => {
                    const share = r.gamesFor / Math.max(1, r.gamesFor + r.gamesAgainst);
                    return (
                      <li key={r.rivalId} className="rivals__row">
                        <Link to={`/entrenadores/${r.rivalId}`} className="player-cell">
                          <Avatar player={playersById.get(r.rivalId)} size="s" />
                          <span className="cell-main">{name(r.rivalId)}</span>
                        </Link>
                        <span className="rivals__bar" aria-hidden="true">
                          <span style={{ width: formatPercent(share), background: p.color }} />
                        </span>
                        <span className="rivals__num">{r.gamesFor}-{r.gamesAgainst}</span>
                        <span className="sr-only">
                          {r.gamesFor} partidas ganadas y {r.gamesAgainst} perdidas en {r.played} combates
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="muted profile__foot">Partidas ganadas y perdidas en los combates registrados.</p>
              </>
            ) : (
              <p className="muted">Aún no tiene combates registrados uno a uno.</p>
            )}
          </section>

          <section className="panel profile__panel" aria-labelledby="recent-title">
            <h2 id="recent-title" className="profile__h">Últimos combates</h2>
            {profile.matches.length ? (
              <ul className="profile__matches">
                {profile.matches.slice(0, 8).map((m) => {
                  const won = m.winnerId === p.id;
                  const rival = m.playerAId === p.id ? m.playerBId : m.playerAId;
                  return (
                    <li key={m.id}>
                      <span className={`profile__result profile__result--${won ? 'win' : 'loss'}`}>{won ? 'V' : 'D'}</span>
                      <span className="profile__vs">
                        contra <strong>{name(rival)}</strong>
                        <span className="muted"> {tournamentsById.get(m.tournamentId)?.name}, {m.round.toLowerCase()}, {formatShortDate(m.playedAt)}</span>
                      </span>
                      <Score match={m} size="s" />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted">Sin combates todavía.</p>
            )}
            <Link to={`/combates?jugador=${p.id}`} className="link">Todos sus combates</Link>
          </section>

          {profile.pokemon.length > 0 && (
            <section className="panel profile__panel" aria-labelledby="mons-title">
              <h2 id="mons-title" className="profile__h">Pokémon que más saca</h2>
              <ol className="mons">
                {profile.pokemon.slice(0, 6).map((m) => (
                  <li key={m.name}>
                    <span>{m.name}</span>
                    <span className="muted">{m.count} {m.count === 1 ? 'combate' : 'combates'}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </section>

      {canEdit && <ProfileEditor player={p} open={editing} onClose={() => setEditing(false)} />}
    </>
  );
}
