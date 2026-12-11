import { Link } from 'react-router';
import { TournamentCover } from '../../components/tournament/TournamentCover';
import { useLeague } from '../../data/LeagueProvider';
import type { Tournament } from '../../data/types';
import { hasMedal } from '../../components/pixel/medals';
import { Medal } from '../../components/ui/Medal';

/** Una edición como la caja de un juego: su portada y, debajo, cómo va o quién ganó. */
export function EditionCard({ tournament: t }: { tournament: Tournament }) {
  const { playersById } = useLeague();
  const winner = t.winnerId ? playersById.get(t.winnerId) : null;
  return (
    <div className="edition">
      <Link to={`/torneos/${t.id}`} className="edition__cover">
        <TournamentCover tournament={t} />
        <span className="edition__name">{t.name}</span>
      </Link>
      <p className="edition__caption">
        {t.status === 'live' ? (
          <span className="live-dot">En juego</span>
        ) : winner ? (
          <span className="edition__champ">{hasMedal(t) && <Medal tournament={t} size="xs" />}<span>Campeón: <strong>{winner.name}</strong></span></span>
        ) : (
          'Próximamente'
        )}
        <span className="edition__season">{t.format}, {t.season}</span>
      </p>
    </div>
  );
}
