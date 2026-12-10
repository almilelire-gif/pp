import { useCallback, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useLeague } from '../../data/LeagueProvider';
import { buildWordGrid, lineCells, readCells, toGridWord, type WordGrid } from '../../lib/wordSearch';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { Reveal, stagger } from '../../motion/Reveal';

type Cell = [number, number];
interface Found { word: string; start: Cell; end: Cell }

const sameCell = (a: Cell | null, b: Cell | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

/** Sopa de letras con los entrenadores y sus Pokémon favoritos. */
export function WordSearch() {
  const { players } = useLeague();
  const compact = useMediaQuery('(max-width: 640px)');
  const cols = compact ? 11 : 15;
  const rows = compact ? 12 : 9;

  const labels = useMemo(
    () => [...players.map((p) => p.name), ...players.map((p) => p.favoritePokemon), 'Liga'].filter((l) => toGridWord(l).length <= Math.max(cols, rows)).slice(0, 13),
    [players, cols, rows],
  );
  const grid = useMemo(() => buildWordGrid(labels, rows, cols, 1540), [labels, rows, cols]);

  if (!players.length) return null;
  // key: si cambia la cuadrícula (rotar el móvil), la partida empieza de cero.
  return <WordSearchBoard key={`${cols}x${rows}-${labels.join()}`} grid={grid} />;
}

function WordSearchBoard({ grid }: { grid: WordGrid }) {
  const [found, setFound] = useState<Found[]>([]);
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [hover, setHover] = useState<Cell | null>(null);
  const [dragging, setDragging] = useState(false);
  const [focus, setFocus] = useState<Cell>([0, 0]);
  const [miss, setMiss] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);

  const foundWords = new Set(found.map((f) => f.word));
  const total = grid.words.length;
  const done = foundWords.size === total;

  const evaluate = useCallback(
    (a: Cell, b: Cell) => {
      const cells = lineCells(a, b);
      if (!cells || cells.length < 3) return false;
      const text = readCells(grid, cells);
      const reversed = text.split('').reverse().join('');
      const hit = grid.words.find((w) => (w.word === text || w.word === reversed) && !found.some((f) => f.word === w.word));
      if (hit) {
        setFound((f) => [...f, { word: hit.word, start: a, end: b }]);
        return true;
      }
      setMiss((n) => n + 1);
      return false;
    },
    [grid, found],
  );

  const cellFromEvent = (e: { clientX: number; clientY: number }): Cell | null => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]');
    if (!el || !boardRef.current?.contains(el)) return null;
    const [r, c] = el.dataset.cell!.split('-').map(Number);
    return [r, c];
  };

  /** Toque o clic sobre una celda: primera = ancla, segunda = intenta palabra. */
  const tap = (cell: Cell) => {
    if (anchor && !sameCell(anchor, cell) && lineCells(anchor, cell)) {
      evaluate(anchor, cell);
      setAnchor(null);
      setHover(null);
      return;
    }
    setAnchor(sameCell(anchor, cell) ? null : cell);
    setHover(cell);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const cell = cellFromEvent(e);
    if (!cell) return;
    setFocus(cell);
    // En pantallas táctiles no capturamos el arrastre: el dedo debe poder hacer scroll.
    if (e.pointerType === 'touch' || (anchor && !sameCell(anchor, cell))) {
      tap(cell);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setAnchor(cell);
    setHover(cell);
    setDragging(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!anchor) return;
    const cell = cellFromEvent(e);
    if (cell && lineCells(anchor, cell)) setHover(cell);
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (anchor && hover && !sameCell(anchor, hover)) {
      evaluate(anchor, hover);
      setAnchor(null);
      setHover(null);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, Cell> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (moves[e.key]) {
      e.preventDefault();
      const next: Cell = [
        Math.min(grid.rows - 1, Math.max(0, focus[0] + moves[e.key][0])),
        Math.min(grid.cols - 1, Math.max(0, focus[1] + moves[e.key][1])),
      ];
      setFocus(next);
      if (anchor && lineCells(anchor, next)) setHover(next);
      boardRef.current?.querySelector<HTMLElement>(`[data-cell="${next[0]}-${next[1]}"]`)?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tap(focus);
    } else if (e.key === 'Escape') {
      setAnchor(null);
      setHover(null);
    }
  };

  const foundCells = new Set(found.flatMap((f) => lineCells(f.start, f.end) ?? []).map(([r, c]) => `${r}-${c}`));
  const selection = anchor && hover ? lineCells(anchor, hover) : null;
  const selected = new Set((selection ?? (anchor ? [anchor] : [])).map(([r, c]) => `${r}-${c}`));
  const capsules: (Found & { live?: boolean; ghost?: boolean })[] = [
    ...found,
    ...(revealed ? grid.words.filter((w) => !foundWords.has(w.word)).map((w) => ({ word: w.word, start: w.start, end: w.end, ghost: true })) : []),
    ...(anchor && hover && selection ? [{ word: '', start: anchor, end: hover, live: true }] : []),
  ];

  return (
    <section className="section wordsearch" aria-labelledby="ws-title">
      <Reveal className="container section__head section__head--center">
        <h2 id="ws-title" className="section__title ri" style={stagger(0)}>Sopa de letras de la liga</h2>
        <p className="section__lead ri" style={stagger(1)}>
          Encuentra a los entrenadores y a sus Pokémon favoritos. Arrastra sobre las letras o toca la primera y la última.
        </p>
      </Reveal>
      <Reveal className="container wordsearch__wrap">
        <div
          ref={boardRef}
          className="ws-board ri"
          data-miss={miss % 2 === 1 ? 'a' : miss > 0 ? 'b' : undefined}
          data-done={done ? '' : undefined}
          style={{ ...stagger(1), ['--cols' as string]: grid.cols, ['--rows' as string]: grid.rows } as CSSProperties}
          role="grid"
          aria-label={`Sopa de letras de ${grid.rows} filas y ${grid.cols} columnas. Usa las flechas para moverte y Enter para marcar el inicio y el final de una palabra.`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDragging(false)}
          onKeyDown={onKeyDown}
        >
          <div className="ws-board__capsules" aria-hidden="true">
            {capsules.map((f, i) => {
              const dr = f.end[0] - f.start[0];
              const dc = f.end[1] - f.start[1];
              return (
                <span
                  key={f.live ? 'live' : `${f.word}-${i}`}
                  className={`ws-capsule${f.live ? ' is-live' : ''}${f.ghost ? ' is-ghost' : ''}`}
                  style={{
                    ['--r0' as string]: f.start[0],
                    ['--c0' as string]: f.start[1],
                    ['--len' as string]: Math.hypot(dr, dc),
                    ['--ang' as string]: `${Math.atan2(dr, dc)}rad`,
                  }}
                />
              );
            })}
          </div>
          {grid.cells.map((row, r) => (
            <div key={r} role="row" className="ws-row">
              {row.map((ch, c) => {
                const isFocus = focus[0] === r && focus[1] === c;
                return (
                  <span
                    key={c}
                    role="gridcell"
                    data-cell={`${r}-${c}`}
                    tabIndex={isFocus ? 0 : -1}
                    aria-selected={selected.has(`${r}-${c}`)}
                    className={`ws-cell${selected.has(`${r}-${c}`) ? ' is-selected' : ''}${foundCells.has(`${r}-${c}`) ? ' is-found' : ''}`}
                    onFocus={() => setFocus([r, c])}
                  >
                    {ch}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        <div className="ws-side ri" style={stagger(2)}>
          <p className="ws-side__count" aria-live="polite">
            {done ? '¡Todas encontradas! Eres digno de la liga.' : `${foundWords.size} de ${total} encontradas`}
          </p>
          <ul className="ws-words">
            {grid.words.map((w) => (
              <li key={w.word} className={`ws-word${foundWords.has(w.word) ? ' is-found' : ''}`}>
                {w.label}
              </li>
            ))}
          </ul>
          <div className="actions">
            {!done && !revealed && (
              <button type="button" className="btn btn--ghost btn--s" onClick={() => setRevealed(true)}>
                Mostrar soluciones
              </button>
            )}
            {(found.length > 0 || revealed) && (
              <button
                type="button"
                className="btn btn--ghost btn--s"
                onClick={() => {
                  setFound([]);
                  setRevealed(false);
                  setAnchor(null);
                  setHover(null);
                }}
              >
                Empezar de nuevo
              </button>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
