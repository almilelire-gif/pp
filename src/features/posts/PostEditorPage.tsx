import { cloneElement, useEffect, useId, useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState, Loading } from '../../components/ui/States';
import { Tabs } from '../../components/ui/Tabs';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import { POST_CATEGORIES, type PostInput, type PostStatus } from '../../data/types';
import { autoExcerpt } from '../../lib/format';
import { renderMarkdown } from '../../lib/markdown';
import { useMediaQuery } from '../../lib/useMediaQuery';

const EMPTY: PostInput = { title: '', excerpt: '', body: '', category: 'cronica', status: 'published', pinned: false, tournamentId: null, matchId: null };
const LIMITS = { title: 140, excerpt: 280, body: 20000 };

export default function PostEditorPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { posts, ready, repo, user, tournaments, matches, playersById, currentTournament } = useLeague();
  const navigate = useNavigate();
  const toast = useToast();
  const wide = useMediaQuery('(min-width: 980px)');
  const original = editing ? posts.find((p) => p.id === id) : undefined;

  const [form, setForm] = useState<PostInput>(() => ({ ...EMPTY, tournamentId: currentTournament?.id ?? null }));
  const [loaded, setLoaded] = useState(!editing);
  const [pane, setPane] = useState<'write' | 'preview'>('write');
  const [errors, setErrors] = useState<Partial<Record<keyof PostInput, string>>>({});
  const [saving, setSaving] = useState<PostStatus | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (editing && original && !loaded) {
      const { title, excerpt, body, category, status, pinned, tournamentId, matchId } = original;
      setForm({ title, excerpt, body, category, status, pinned, tournamentId, matchId });
      setLoaded(true);
    }
  }, [editing, original, loaded]);

  // Avisa antes de salir con cambios sin guardar, tanto al navegar dentro de la web como al cerrar la pestaña.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saving && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = <K extends keyof PostInput>(key: K, value: PostInput[K]) => {
    setForm((f) => ({ ...f, [key]: value, ...(key === 'tournamentId' ? { matchId: null } : {}) }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
  };

  const tournamentMatches = useMemo(
    () => matches.filter((m) => m.tournamentId === form.tournamentId),
    [matches, form.tournamentId],
  );

  if (editing && !ready.posts) return <div className="page-loading"><Loading /></div>;
  if (editing && !original) {
    return (
      <>
        <PageHeader title="No encontramos esa novedad" seed={41} />
        <section className="container narrow section-pad">
          <EmptyState title="Puede que se haya eliminado" action={<Link to="/novedades" className="btn btn--primary">Volver a novedades</Link>} />
        </section>
      </>
    );
  }
  const canEdit = !original || user?.member?.role === 'admin' || original.authorUid === user?.uid;
  if (!canEdit) {
    return (
      <>
        <PageHeader title="Solo su autor puede editarla" seed={41} />
        <section className="container narrow section-pad">
          <EmptyState title={`Esta novedad es de ${original?.authorName}`}>Pídele a esa persona o a un admin que haga el cambio.</EmptyState>
        </section>
      </>
    );
  }

  const validate = () => {
    const e: typeof errors = {};
    const title = form.title.trim();
    if (title.length < 3) e.title = 'Escribe un título de al menos 3 caracteres.';
    if (title.length > LIMITS.title) e.title = `El título no puede pasar de ${LIMITS.title} caracteres.`;
    if (!form.body.trim()) e.body = 'Escribe el texto de la novedad.';
    if (form.body.length > LIMITS.body) e.body = 'El texto es demasiado largo.';
    if (form.excerpt.length > LIMITS.excerpt) e.excerpt = `El resumen no puede pasar de ${LIMITS.excerpt} caracteres.`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (status: PostStatus) => {
    if (!repo || !user || !validate()) {
      setPane('write');
      return;
    }
    setSaving(status);
    const input: PostInput = { ...form, status, excerpt: form.excerpt.trim() || autoExcerpt(form.body) };
    try {
      let postId = id!;
      if (original) await repo.updatePost(original.id, input, original);
      else postId = await repo.createPost(input, user);
      setDirty(false);
      toast(status === 'draft' ? 'Borrador guardado' : original?.status === 'published' ? 'Cambios guardados' : 'Novedad publicada');
      // Esperamos a que se desbloquee la navegación antes de salir.
      setTimeout(() => navigate(`/novedades/${postId}`), 0);
    } catch (e) {
      toast(`No se ha podido guardar: ${(e as Error).message}`, 'error');
    } finally {
      setSaving(null);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save('published');
  };

  const name = (pid: string) => playersById.get(pid)?.name ?? '';
  const publishLabel = original?.status === 'published' ? 'Guardar cambios' : 'Publicar';
  const preview = (
    <div className="editor__preview panel" aria-label="Vista previa">
      <p className="muted editor__preview-kicker">Vista previa</p>
      <h2 className="editor__preview-title">{form.title || 'Sin título'}</h2>
      {(form.excerpt || form.body) && <p className="article__lead">{form.excerpt || autoExcerpt(form.body)}</p>}
      <div className="prose">{form.body ? renderMarkdown(form.body) : <p className="muted">El texto aparecerá aquí mientras escribes.</p>}</div>
    </div>
  );

  return (
    <>
      <PageHeader title={editing ? 'Editar novedad' : 'Nueva novedad'} lead="Escribe para toda la pandilla. Se publica al momento." seed={editing ? 52 : 51} />
      <section className="container section-pad">
        {!loaded ? (
          <Loading />
        ) : (
          <form className="editor" onSubmit={onSubmit} noValidate>
            <div className="editor__form">
              {!wide && (
                <Tabs label="Modo del editor" value={pane} onChange={setPane} items={[{ value: 'write', label: 'Escribir' }, { value: 'preview', label: 'Vista previa' }]} size="s" />
              )}
              {(wide || pane === 'write') && (
                <>
                  <Field label="Título" error={errors.title} count={`${form.title.length}/${LIMITS.title}`}>
                    <input className="field__control field__control--title" value={form.title} maxLength={LIMITS.title + 20} onChange={(e) => set('title', e.target.value)} placeholder="La final se juega el sábado" autoFocus={!editing} aria-invalid={!!errors.title} />
                  </Field>

                  <fieldset className="field">
                    <legend className="field__label">Categoría</legend>
                    <div className="segmented">
                      {POST_CATEGORIES.map((c) => (
                        <label key={c.value} className={`segmented__opt cat-opt cat-opt--${c.value}`}>
                          <input type="radio" name="category" value={c.value} checked={form.category === c.value} onChange={() => set('category', c.value)} />
                          <span>{c.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div className="field-row">
                    <Field label="Torneo">
                      <select className="field__control" value={form.tournamentId ?? ''} onChange={(e) => set('tournamentId', e.target.value || null)}>
                        <option value="">Ninguno</option>
                        {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Combate relacionado" hint={!form.tournamentId ? 'Elige antes un torneo' : undefined}>
                      <select className="field__control" value={form.matchId ?? ''} disabled={!form.tournamentId} onChange={(e) => set('matchId', e.target.value || null)}>
                        <option value="">Ninguno</option>
                        {tournamentMatches.map((m) => (
                          <option key={m.id} value={m.id}>{m.round}: {name(m.playerAId)} {m.scoreA}-{m.scoreB} {name(m.playerBId)}</option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <Field label="Texto" error={errors.body} hint="Usa ## para títulos, - para listas, **negrita**, *cursiva* y > para citas. Extras: ![pie de foto](sprite:p-mile) pone el sprite de un entrenador como foto (también hay poses: sprite:prego-llorando, sprite:isma-permiso), y un bloque que empiece por !!! Título sale como recuadro. En Prensa, un ## al principio es el antetítulo.">
                    <textarea className="field__control field__control--body" value={form.body} onChange={(e) => set('body', e.target.value)} rows={14} placeholder={'Qué pasó, quién ganó y por qué.\n\n## Lo mejor de la jornada\n\n- ...'} aria-invalid={!!errors.body} />
                  </Field>

                  <Field label="Resumen" error={errors.excerpt} count={`${form.excerpt.length}/${LIMITS.excerpt}`} hint="Opcional. Si lo dejas vacío usamos el primer párrafo.">
                    <textarea className="field__control" rows={2} value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} aria-invalid={!!errors.excerpt} />
                  </Field>

                  <label className="check">
                    <input type="checkbox" checked={form.pinned} onChange={(e) => set('pinned', e.target.checked)} />
                    <span>Fijar arriba del todo en novedades</span>
                  </label>
                </>
              )}
              {!wide && pane === 'preview' && preview}

              <div className="editor__actions">
                <button type="button" className="btn btn--ghost" disabled={!!saving} onClick={() => save('draft')}>
                  {saving === 'draft' ? 'Guardando…' : 'Guardar borrador'}
                </button>
                <button type="submit" className="btn btn--primary" disabled={!!saving}>
                  {saving && saving !== 'draft' ? 'Publicando…' : publishLabel}
                </button>
              </div>
            </div>
            {wide && preview}
          </form>
        )}
      </section>

      <Dialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="Tienes cambios sin guardar"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => blocker.proceed?.()}>Salir sin guardar</button>
            <button type="button" className="btn btn--primary" onClick={() => blocker.reset?.()}>Seguir editando</button>
          </>
        }
      >
        <p>Si sales ahora, lo que has escrito desde la última vez que guardaste se pierde.</p>
      </Dialog>
    </>
  );
}

/**
 * Campo con etiqueta, contador y ayuda. La etiqueta da el nombre accesible solo con
 * el texto de la etiqueta; contador, ayuda y error se anuncian como descripción.
 */
function Field({ label, error, hint, count, children }: { label: string; error?: string; hint?: string; count?: string; children: ReactElement<{ id?: string; 'aria-describedby'?: string }> }) {
  const id = useId();
  const describedBy = [count && `${id}-count`, (error || hint) && `${id}-msg`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field" data-invalid={error ? '' : undefined}>
      <span className="field__label">
        <label htmlFor={id}>{label}</label>
        {count && <span className="field__count" id={`${id}-count`}>{count}</span>}
      </span>
      {cloneElement(children, { id, 'aria-describedby': describedBy })}
      {error ? (
        <span className="field__error" id={`${id}-msg`} role="alert">{error}</span>
      ) : hint ? (
        <span className="field__hint" id={`${id}-msg`}>{hint}</span>
      ) : null}
    </div>
  );
}
