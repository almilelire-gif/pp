import { useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import { scoreProblem } from '../../data/jornada';
import { KNOCKOUT_ROUNDS, matchdayFromRound, replaysOf, type Match, type MatchInput } from '../../data/types';
import { badLinks, parseReplayLinks } from '../../lib/replay';
import { parseTeam } from '../../lib/showdown';
import { ReplayField } from './ReplayField';

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

/**
 * Registrar un combate suelto o corregir uno existente (`initial`). El ganador se deduce
 * del marcador, y las reglas de Firestore lo vuelven a comprobar.
 */
export function MatchForm({ onDone, formId, initial }: { onDone: (id: string) => void; formId: string; initial?: Match }) {
  const { tournaments, players, currentTournament, matches, repo, user } = useLeague();
  const toast = useToast();
  // El formulario puede montarse antes de que lleguen los torneos: sin elección
  // explícita, se usa el torneo en curso en cuanto esté disponible.
  const [pickedTournament, setTournamentId] = useState(initial?.tournamentId ?? '');
  const tournamentId = pickedTournament || currentTournament?.id || tournaments[0]?.id || '';
  const t = tournaments.find((x) => x.id === tournamentId);
  const [round, setRound] = useState(initial?.round ?? '');
  const [playedAt, setPlayedAt] = useState(toLocalInput(initial?.playedAt ?? new Date()));
  const [playerAId, setA] = useState(initial?.playerAId ?? '');
  const [playerBId, setB] = useState(initial?.playerBId ?? '');
  const [scoreA, setScoreA] = useState(String(initial?.scoreA ?? 2));
  const [scoreB, setScoreB] = useState(String(initial?.scoreB ?? 1));
  const [teamA, setTeamA] = useState(initial?.teamA.join(', ') ?? '');
  const [teamB, setTeamB] = useState(initial?.teamB.join(', ') ?? '');
  const [replays, setReplays] = useState(initial ? replaysOf(initial).join('\n') : '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const roundOptions = useMemo(() => {
    const jornadas = new Set(matches.filter((m) => m.tournamentId === tournamentId && m.stage === 'grupo').map((m) => m.round));
    const next = `Jornada ${jornadas.size + 1}`;
    return [...jornadas, next, ...KNOCKOUT_ROUNDS];
  }, [matches, tournamentId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const sa = Number(scoreA);
    const sb = Number(scoreB);
    if (!tournamentId || !t) return setError('Elige un torneo.');
    if (!round.trim()) return setError('Indica la ronda, por ejemplo "Jornada 3" o "Final".');
    if (!playerAId || !playerBId) return setError('Elige a los dos entrenadores.');
    if (playerAId === playerBId) return setError('Un entrenador no puede combatir contra sí mismo.');
    const problem = scoreProblem(t, sa, sb);
    if (problem) return setError(problem);
    if (badLinks(parseReplayLinks(replays)).length) return setError('Los enlaces de las repeticiones tienen que empezar por https://.');
    if (!repo || !user) return setError('Necesitas entrar como miembro para registrar combates.');

    const stage = (KNOCKOUT_ROUNDS as readonly string[]).includes(round.trim()) ? 'eliminatoria' : 'grupo';
    const input: MatchInput = {
      tournamentId,
      stage,
      round: round.trim(),
      matchday: matchdayFromRound(stage, round),
      playedAt: new Date(playedAt),
      playerAId,
      playerBId,
      scoreA: sa,
      scoreB: sb,
      format: t.format,
      teamA: parseTeam(teamA),
      teamB: parseTeam(teamB),
      notes: notes.trim(),
      replayUrls: parseReplayLinks(replays),
    };
    setSaving(true);
    try {
      if (initial) {
        await repo.updateMatch(initial.id, input);
        toast('Combate corregido');
        onDone(initial.id);
      } else {
        const id = await repo.createMatch(input, user);
        toast('Combate registrado');
        onDone(id);
      }
    } catch (err) {
      setError(`No se ha podido guardar: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form id={formId} className="match-form" onSubmit={submit} noValidate aria-busy={saving}>
      <div className="field-row">
        <label className="field">
          <span className="field__label">Torneo</span>
          <select className="field__control" value={tournamentId} onChange={(e) => setTournamentId(e.target.value)}>
            {tournaments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Ronda</span>
          <input className="field__control" list="round-options" value={round} onChange={(e) => setRound(e.target.value)} placeholder={roundOptions[0]} />
          <datalist id="round-options">{roundOptions.map((r) => <option key={r} value={r} />)}</datalist>
        </label>
      </div>
      <label className="field">
        <span className="field__label">Fecha y hora</span>
        <input type="datetime-local" className="field__control" value={playedAt} onChange={(e) => setPlayedAt(e.target.value)} />
      </label>

      <div className="match-form__versus">
        {([
          ['A', playerAId, setA, scoreA, setScoreA, teamA, setTeamA],
          ['B', playerBId, setB, scoreB, setScoreB, teamB, setTeamB],
        ] as const).map(([side, pid, setP, score, setScore, team, setTeam]) => (
          <fieldset key={side} className="match-form__side">
            <legend className="field__label">Entrenador {side}</legend>
            <select className="field__control" value={pid} onChange={(e) => setP(e.target.value)} aria-label={`Entrenador ${side}`}>
              <option value="">Elige…</option>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <label className="field field--inline">
              <span className="field__label">Partidas ganadas</span>
              <input type="number" inputMode="numeric" min={0} max={9} className="field__control field__control--score" value={score} onChange={(e) => setScore(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Equipo</span>
              <textarea className="field__control" rows={2} value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Garchomp, Rotom, Gengar o el export de Showdown" />
            </label>
          </fieldset>
        ))}
      </div>

      <ReplayField
        value={replays}
        onChange={setReplays}
        a={players.find((p) => p.id === playerAId)}
        b={players.find((p) => p.id === playerBId)}
        teamA={teamA}
        teamB={teamB}
        onTeams={(x, y) => {
          setTeamA(x);
          setTeamB(y);
        }}
      />
      <label className="field">
        <span className="field__label">Notas</span>
        <textarea className="field__control" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Qué decidió el combate" />
      </label>
      {error && <p className="field__error" role="alert">{error}</p>}
    </form>
  );
}
