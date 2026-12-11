import { Link } from 'react-router';
import { PixelScene } from '../../components/pixel/PixelScene';
import { useLeague } from '../../data/LeagueProvider';
import type { Tournament } from '../../data/types';
import { hasMedal } from '../../components/pixel/medals';
import { Medal } from '../../components/ui/Medal';

const SEEDS: Record<string, number> = { meadow: 31, snow: 52, volcano: 73, coast: 94 };

/** Tarjeta vertical de edición, como un libro: título arriba e ilustración del bioma debajo. */
export function EditionCard({ tournament: t }: { tournament: Tournament }) {
  const { playersById } = useLeague();
  const winner = t.winnerId ? playersById.get(t.winnerId) : null;
  return (
    <div className="edition">
      <Link to={`/torneos/${t.id}`} className="edition__card">
        <span className="edition__label">
          <span className="edition__num">Edición {t.edition}</span>
          <span className="edition__name">{t.name}</span>
        </span>
        <PixelScene biome={t.biome} seed={SEEDS[t.biome] + t.edition} w={96} h={112} horizon={0.56} tree={t.biome === 'meadow' ? 'left' : false} still className="edition__scene" />
        <span className="edition__format">{t.format}</span>
      </Link>
      <p className="edition__caption">
        {t.status === 'live' ? (
          <span className="live-dot">En juego</span>
        ) : winner ? (
          <span className="edition__champ">{hasMedal(t) && <Medal tournament={t} size="xs" />}<span>Campeón: <strong>{winner.name}</strong></span></span>
        ) : (
          'Próximamente'
        )}
        <span className="edition__season">{t.season}</span>
      </p>
    </div>
  );
}
