import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { PixelScene } from '../../components/pixel/PixelScene';
import { TerrainEdge } from '../../components/pixel/TerrainEdge';
import { Avatar } from '../../components/ui/Avatar';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';

export default function LoginPage() {
  const { auth, user, isMember, mode, playersById } = useLeague();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const from = (location.state as { from?: string } | null)?.from ?? '/publicar';
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && isMember) navigate(from, { replace: true });
  }, [user, isMember, from, navigate]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      toast('Sesión iniciada');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="login">
      <PixelScene biome="meadow" seed={314} w={320} h={180} horizon={0.64} tree="left" className="login__scene" />
      <div className="container login__wrap">
        <div className="login__card panel">
          <h1 className="login__title">Acceso de miembros</h1>
          <p className="login__lead">
            Entra para publicar novedades y registrar combates. Para consultar tablas y crónicas no hace falta cuenta.
          </p>

          {user && !isMember && (
            <p className="notice-inline">
              Has entrado como {user.displayName}, pero tu cuenta no está en la lista de la liga. <Link to="/publicar" className="link">Ver cómo pedir acceso</Link>
            </p>
          )}

          {mode === 'firebase' && (
            <button type="button" className="btn btn--primary btn--block" disabled={!!busy} onClick={() => run('google', () => auth!.signInWithGoogle())}>
              <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
              {busy === 'google' ? 'Abriendo Google…' : 'Entrar con Google'}
            </button>
          )}

          {mode === 'demo' && auth?.demoAccounts && (
            <>
              <p className="login__demo">
                Modo demo: Firebase no está configurado todavía. Elige un entrenador para probar la publicación; los cambios se guardan solo en este navegador.
              </p>
              <ul className="login__accounts">
                {auth.demoAccounts.map((a) => (
                  <li key={a.uid}>
                    <button type="button" className="account-pick" disabled={!!busy} onClick={() => run(a.uid, () => auth.signInAsDemo!(a))}>
                      <Avatar player={playersById.get(a.playerId)} size="m" />
                      <span>{busy === a.uid ? 'Entrando…' : a.displayName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {error && <p className="field__error" role="alert">{error}</p>}
          <Link to="/" className="link login__back">Volver al inicio</Link>
        </div>
      </div>
      <TerrainEdge side="bottom" seed={61} />
    </section>
  );
}
