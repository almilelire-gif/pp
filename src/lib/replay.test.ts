import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aiPrompt, cleanLog, defaultMapping, guessMapping, parseReplayLinks, replayId, sideOf, summarizeLog, survivors, swapMapping, teamsFrom } from './replay';

const LOG = readFileSync(new URL('./__fixtures__/replay-gen9ou.log', import.meta.url), 'utf8');

/** La misma partida con los lados cambiados: así se prueba juntar dos partidas. */
const SWAPPED = LOG.replace(/p1/g, 'pX').replace(/p2/g, 'p1').replace(/pX/g, 'p2');

describe('enlaces de repetición', () => {
  it('reconoce los de Showdown, también privados y con .json', () => {
    expect(replayId('https://replay.pokemonshowdown.com/gen9ou-2077104458')).toBe('gen9ou-2077104458');
    expect(replayId('https://replay.pokemonshowdown.com/gen9ou-2077104458-abc123def456pw')).toBe('gen9ou-2077104458-abc123def456pw');
    expect(replayId(' https://replay.pokemonshowdown.com/smogtours-gen9ou-123.json ')).toBe('smogtours-gen9ou-123');
    expect(replayId('https://replay.pokemonshowdown.com/gen9ou-123?p2')).toBe('gen9ou-123');
    expect(replayId('http://replay.pokemonshowdown.com/gen9ou-123')).toBeNull();
    expect(replayId('https://example.com/gen9ou-123')).toBeNull();
    expect(replayId('no es un enlace')).toBeNull();
  });

  it('separa varios enlaces pegados juntos', () => {
    expect(parseReplayLinks('https://a.com/1\n https://a.com/2, https://a.com/1  https://a.com/3')).toEqual(['https://a.com/1', 'https://a.com/2', 'https://a.com/3']);
    expect(parseReplayLinks('')).toEqual([]);
  });
});

describe('lectura de una partida', () => {
  const s = summarizeLog(LOG);

  it('jugadores, formato, turnos y ganador', () => {
    expect(s.sides.p1.name).toBe('EntrenadorRojo');
    expect(s.sides.p2.name).toBe('AzulMaster');
    expect(s.format).toBe('[Gen 9] OU');
    expect(s.turns).toBe(11);
    expect(s.winner).toBe('p1');
  });

  it('equipos con la forma real de los comodines', () => {
    expect(s.sides.p1.team).toEqual(['Garchomp', 'Rotom-Wash', 'Ferrothorn', 'Gengar', 'Urshifu-Rapid-Strike', 'Pelipper']);
    expect(s.sides.p2.team).toHaveLength(6);
  });

  it('quién debilitó a quién: ataques sí, veneno y trampas no', () => {
    expect(s.faints.map((f) => `${f.species}:${f.by?.species ?? '-'}`)).toEqual([
      'Garchomp:Dragapult', 'Kingambit:Urshifu-Rapid-Strike', 'Urshifu-Rapid-Strike:Great Tusk', 'Great Tusk:Rotom-Wash',
      'Dragapult:Rotom-Wash', 'Rotom-Wash:-', 'Toxapex:Gengar', 'Gholdengo:Gengar', 'Corviknight:Gengar',
    ]);
    expect(s.faints[0]).toMatchObject({ side: 'p1', turn: 1 });
    expect(s.mvp).toEqual({ side: 'p1', species: 'Gengar', kos: 3 });
    expect(s.sides.p1.crits).toBe(1);
    expect(s.sides.p2.crits).toBe(1);
    expect(survivors(s, 'p1')).toBe(3);
    expect(survivors(s, 'p2')).toBe(0);
  });

  it('un registro vacío o raro no rompe nada', () => {
    const e = summarizeLog('hola\n|faint|\n|move|\n|-damage|zz|0 fnt');
    expect(e.turns).toBe(0);
    expect(e.winner).toBeNull();
    expect(e.mvp).toBeNull();
  });
});

describe('quién es quién', () => {
  const g1 = summarizeLog(LOG);
  const g2 = summarizeLog(SWAPPED);
  const a = { id: 'p-a', names: ['Rojo', 'El Rojo'] };
  const b = { id: 'p-b', names: ['Azul'] };

  it('por parecido de nombre, aunque cambien de lado entre partidas', () => {
    const m = guessMapping([g1, g2], a, b)!;
    expect(m).toEqual({ EntrenadorRojo: 'A', AzulMaster: 'B' });
    expect(sideOf(g1, m, 'A')).toBe('p1');
    expect(sideOf(g2, m, 'A')).toBe('p2');
    expect(teamsFrom([g1, g2], m).A[0]).toBe('Garchomp');
  });

  it('por lo recordado de otras veces y, si no, por los equipos apuntados', () => {
    const c = { id: 'p-c', names: ['Carla'] };
    const d = { id: 'p-d', names: ['Dani'] };
    expect(guessMapping([g1], c, d, { azulmaster: 'p-c' })).toEqual({ AzulMaster: 'A', EntrenadorRojo: 'B' });
    expect(guessMapping([g1], { ...c, team: ['Gengar', 'Garchomp'] }, d)).toEqual({ EntrenadorRojo: 'A', AzulMaster: 'B' });
    expect(guessMapping([g1], c, d)).toBeNull();
    expect(swapMapping(defaultMapping([g1]))).toEqual({ EntrenadorRojo: 'B', AzulMaster: 'A' });
  });
});

describe('texto para la IA', () => {
  it('lleva el registro sin la charla y dice quién es quién', () => {
    const text = aiPrompt({ a: 'Rojo', b: 'Azul', score: '2-1', format: 'Individual', games: [{ url: 'https://x/1', log: LOG, mapping: { EntrenadorRojo: 'A', AzulMaster: 'B' } }, { url: 'https://x/2' }] });
    expect(text).toContain('Rojo contra Azul');
    expect(text).toContain('«EntrenadorRojo» es Rojo');
    expect(text).toContain('|move|p1a: Gengar|Shadow Ball');
    expect(text).not.toContain('suerte!');
    expect(text).toContain('No se pudo descargar');
    expect(cleanLog(LOG)).not.toMatch(/^\|j\|/m);
  });
});
