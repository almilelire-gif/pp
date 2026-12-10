import { Link } from 'react-router';
import { PixelScene } from '../../components/pixel/PixelScene';
import { TerrainEdge } from '../../components/pixel/TerrainEdge';
import { useLeague } from '../../data/LeagueProvider';
import { Reveal, stagger } from '../../motion/Reveal';

/** Franja paisajística intermedia: invita a publicar y enseña el editor. */
export function PublishBand() {
  const { isMember, currentTournament } = useLeague();
  return (
    <section className="band" aria-labelledby="band-title">
      <TerrainEdge side="top" seed={12} />
      <PixelScene biome="meadow" seed={808} w={320} h={200} horizon={0.72} tree="left" treeX={0.06} treeSize={0.16} cloudZone={[0.8, 1.02]} className="band__scene" parallax />
      <Reveal className="container band__content">
        <h2 id="band-title" className="band__title ri" style={stagger(0)}>
          ¿Has jugado tu combate?
          <span>Cuéntalo y que quede en la historia</span>
        </h2>
        <ul className="band__points">
          <li className="ri" style={stagger(1)}>Escribe con formato sencillo: títulos, listas y negritas.</li>
          <li className="ri" style={stagger(2)}>Enlaza la crónica a su torneo y a su combate.</li>
          <li className="ri" style={stagger(3)}>Aparece al momento para toda la pandilla.</li>
        </ul>
        <div className="editor-preview ri" style={stagger(4)} aria-hidden="true">
          <div className="editor-preview__bar">
            <span className="editor-preview__tab is-active">Escribir</span>
            <span className="editor-preview__tab">Vista previa</span>
          </div>
          <div className="editor-preview__body">
            <span className="editor-preview__field editor-preview__field--title">Crónica de la jornada 5</span>
            <span className="editor-preview__chips">
              <span className="cat cat--cronica">Crónica</span>
              <span className="mon-chip">{currentTournament?.name ?? 'Torneo'}</span>
            </span>
            <span className="editor-preview__line" />
            <span className="editor-preview__line editor-preview__line--short" />
            <span className="editor-preview__line" />
          </div>
          <div className="editor-preview__foot">
            <span className="btn btn--ghost btn--s">Guardar borrador</span>
            <span className="btn btn--primary btn--s">Publicar</span>
          </div>
        </div>
        <div className="ri band__cta" style={stagger(5)}>
          <Link to={isMember ? '/publicar' : '/entrar'} className="btn btn--primary">
            {isMember ? 'Escribir una novedad' : 'Entrar para publicar'}
          </Link>
        </div>
      </Reveal>
      <TerrainEdge side="bottom" seed={13} />
    </section>
  );
}
