import { EditionsSection } from './EditionsSection';
import { Hero } from './Hero';
import { LeagueMapSection } from './LeagueMapSection';
import { PublishBand } from './PublishBand';
import { ResultsStrip } from './ResultsStrip';
import { StoriesSection } from './StoriesSection';
import { WordSearch } from './WordSearch';

export function HomePage() {
  return (
    <>
      <Hero />
      <ResultsStrip />
      <LeagueMapSection />
      <EditionsSection />
      <StoriesSection />
      <PublishBand />
      <WordSearch />
    </>
  );
}
