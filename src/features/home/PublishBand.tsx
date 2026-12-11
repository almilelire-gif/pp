import { Link } from 'react-router';
import { PixelScene } from '../../components/pixel/PixelScene';
import { TerrainEdge } from '../../components/pixel/TerrainEdge';
import { useLeague } from '../../data/LeagueProvider';
import { Reveal, stagger } from '../../motion/Reveal';

/**
 * El único paisaje en mitad de la portada: cierra las novedades con la invitación a
 * escribir y separa "lo que pasa ahora" de "lo que ya pasó".
 */
export function PublishBand() {
  const { isMember } = useLeague();
  return (
    <section className="band" aria-labelledby="band-title">
      <TerrainEdge side="top" seed={12} />
      <PixelScene biome="meadow" seed={808} w={320} h={140} horizon={0.7} tree="left" treeX={0.06} treeSize={0.18} cloudZone={[0.72, 1.02]} className="band__scene" parallax />
      <Reveal className="container band__content">
        <h2 id="band-title" className="band__title ri" style={stagger(0)}>
          ¿Ya habéis jugado la jornada?
          <span>Apuntadla y que quede en la historia</span>
        </h2>
        <div className="ri band__cta" style={stagger(1)}>
          {isMember ? (
            <>
              <Link to="/jornada" className="btn btn--primary">Apuntar la jornada</Link>
              <Link to="/publicar" className="btn btn--glass">Escribir la crónica</Link>
            </>
          ) : (
            <Link to="/entrar" className="btn btn--primary">Entrar para apuntarla</Link>
          )}
        </div>
      </Reveal>
      <TerrainEdge side="bottom" seed={13} />
    </section>
  );
}
