import { useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import { KNOCKOUT_ROUNDS, matchdayFromRound, type MatchInput } from '../../data/types';

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const parseTeam = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 6);

/** Registrar un combate nuevo. El ganador se deduce del marcador (y las reglas de Firestore lo comprueban). */
export function MatchForm({ onDone, formId }: { onDone: (id: string) => void; formId: string }) {
  const { tournaments, players, currentTournament, matches, repo, user } = useLeague();
  const toast = useToast();
  // El formulario puede montarse antes de que lleguen los torneos: sin elección
  // explícita, se usa el torneo en curso en cuanto esté disponible.
  const [pickedTournament, setTournamentId] = useState('');
  const tournamentId = pickedTournament || currentTournament?.id || tournaments[0]?.id || '';
  const t = tournaments.find((x) => x.id === tournamentId);
  const [round, setRound] = useState('');
  const [playedAt, setPlayedAt] = useState(toLocalInput(new Date()));
  const [playerAId, setA] = useState('');
  const [playerBId, setB] = useState('');
  const [scoreA, setScoreA] = useState('2');
  const [scoreB, setScoreB] = useState('0');
  const [teamA, setTeamA] = useState('');
  const [teamB, setTeamB] = useState('');
  const [notes, setNotes] = useState('');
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
    if (!Number.isInteger(sa) || !Number.isInteger(sb) || sa < 0 || sb < 0 || sa > 9 || sb > 9) return setError('El marcador debe ser un número entero entre 0 y 9.');
    if (sa === sb) return setError('No hay empates: el marcador tiene que tener un ganador.');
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
    };
    setSaving(true);
    try {
      const id = await repo.createMatch(input, user);
      toast('Combate registrado');
      onDone(id);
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
              <span className="field__label">Equipo (separado por comas)</span>
              <input className="field__control" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Garchomp, Rotom, Gengar" />
            </label>
          </fieldset>
        ))}
      </div>

      <label className="field">
        <span className="field__label">Notas</span>
        <textarea className="field__control" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Qué decidió el combate" />
      </label>
      {error && <p className="field__error" role="alert">{error}</p>}
    </form>
  );
}
