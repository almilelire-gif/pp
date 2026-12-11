import { Link } from 'react-router';
import { TeamList } from '../../components/graph/LeagueGraph';
import { Avatar } from '../../components/ui/Avatar';
import { useLeague } from '../../data/LeagueProvider';
import { categoryLabel, type Match } from '../../data/types';
import { formatDate, formatTime } from '../../lib/format';

/** Ficha completa de un combate: marcador, equipos, notas, historial entre ambos y crónicas que lo citan. */
export function MatchDetail({ match: m, onEdit, onDelete }: { match: Match; onEdit?: () => void; onDelete?: () => void }) {
  const { playersById, tournamentsById, matches, posts, user } = useLeague();
  // Quien lo registró puede corregirlo o borrarlo; un admin, cualquiera (las reglas hacen lo mismo).
  const canEdit = Boolean(user?.member && (m.createdBy === user.uid || user.member.role === 'admin'));
  const a = playersById.get(m.playerAId);
  const b = playersById.get(m.playerBId);
  const t = tournamentsById.get(m.tournamentId);
  const h2h = matches.filter(
    (x) => (x.playerAId === m.playerAId && x.playerBId === m.playerBId) || (x.playerAId === m.playerBId && x.playerBId === m.playerAId),
  );
  const aWins = h2h.filter((x) => x.winnerId === m.playerAId).length;
  const related = posts.filter((p) => p.matchId === m.id && p.status === 'published');

  return (
    <div className="match-detail">
      <p className="match-detail__kicker">
        {t?.name}, {m.round.toLowerCase()}. {formatDate(m.playedAt)} a las {formatTime(m.playedAt)}
      </p>
      <div className="match-detail__board">
        <div className={`match-detail__player${m.winnerId === m.playerAId ? ' is-winner' : ''}`}>
          <Avatar player={a} size="xl" />
          <span className="match-detail__name">{a?.name}</span>
          <span className="match-detail__nick">{a?.nickname}</span>
        </div>
        <div className="match-detail__score" aria-label={`Marcador ${m.scoreA} a ${m.scoreB}`}>
          <span>{m.scoreA}</span>
          <span className="match-detail__dash" aria-hidden="true">-</span>
          <span>{m.scoreB}</span>
        </div>
        <div className={`match-detail__player${m.winnerId === m.playerBId ? ' is-winner' : ''}`}>
          <Avatar player={b} size="xl" />
          <span className="match-detail__name">{b?.name}</span>
          <span className="match-detail__nick">{b?.nickname}</span>
        </div>
      </div>
      <p className="match-detail__winner">
        Gana <strong>{playersById.get(m.winnerId)?.name}</strong> en formato {m.format.toLowerCase()}.
      </p>
      {m.notes && <blockquote className="match-detail__notes">{m.notes}</blockquote>}
      {m.replayUrl && (
        <p>
          <a className="link" href={m.replayUrl} target="_blank" rel="noopener noreferrer">Ver la repetición</a>
        </p>
      )}

      <div className="detail__teams">
        <TeamList label={a?.name ?? '?'} team={m.teamA} />
        <TeamList label={b?.name ?? '?'} team={m.teamB} />
      </div>

      <div className="h2h">
        <p className="h2h__title">Historial entre {a?.name} y {b?.name}</p>
        <div className="h2h__bar" aria-hidden="true">
          <span style={{ flexGrow: aWins || 0.0001, background: a?.color }} />
          <span style={{ flexGrow: h2h.length - aWins || 0.0001, background: b?.color }} />
        </div>
        <p className="h2h__text">
          {a?.name} {aWins}, {b?.name} {h2h.length - aWins}, en {h2h.length} {h2h.length === 1 ? 'combate' : 'combates'}.
        </p>
        <Link className="link" to={`/combates?jugador=${m.playerAId}&q=${encodeURIComponent(b?.name ?? '')}`}>
          Ver todos sus enfrentamientos
        </Link>
      </div>

      {related.length > 0 && (
        <div className="match-detail__posts">
          <p className="h2h__title">Se habla de este combate en</p>
          <ul>
            {related.map((p) => (
              <li key={p.id}>
                <Link to={`/novedades/${p.id}`} className="link">{p.title}</Link>{' '}
                <span className={`cat cat--${p.category}`}>{categoryLabel(p.category)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {canEdit && (onEdit || onDelete) && (
        <div className="match-detail__actions">
          {onEdit && <button type="button" className="btn btn--ghost btn--s" onClick={onEdit}>Corregir resultado</button>}
          {onDelete && <button type="button" className="btn btn--danger btn--s" onClick={onDelete}>Borrar combate</button>}
        </div>
      )}
    </div>
  );
}
