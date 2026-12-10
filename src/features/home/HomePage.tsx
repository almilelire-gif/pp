import { Hero } from './Hero';
import { HistorySection } from './HistorySection';
import { NewsSection } from './NewsSection';
import { NowSection } from './NowSection';
import { PublishBand } from './PublishBand';
import { WordSearch } from './WordSearch';

/**
 * Una pregunta por bloque, de lo más actual a lo más antiguo:
 * qué es esto (portada) → cómo va el torneo → qué se cuenta → qué pasó antes → a jugar.
 * Cada dato aparece una sola vez; el detalle vive en su página.
 */
export function HomePage() {
  return (
    <>
      <Hero />
      <NowSection />
      <NewsSection />
      <PublishBand />
      <HistorySection />
      <WordSearch />
    </>
  );
}
