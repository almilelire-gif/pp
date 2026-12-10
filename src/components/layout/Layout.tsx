import { Suspense } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import { Footer } from './Footer';
import { Header } from './Header';
import { ErrorState, Loading } from '../ui/States';

export function Layout() {
  const { backend, error, ready } = useLeague();
  // Si no arranca el backend (configuración incorrecta, chunk sin red...) o fallan los
  // datos base (reglas sin desplegar), ninguna página puede pintarse: lo decimos aquí
  // en vez de dejar un "Cargando…" eterno.
  const fatal = error && (!backend || !ready.tournaments || !ready.matches || !ready.players) ? error : null;

  return (
    <>
      <a href="#main" className="skip-link">Saltar al contenido</a>
      <ScrollRestoration getKey={(location) => location.pathname} />
      <Header />
      <main id="main" tabIndex={-1}>
        {fatal ? (
          <div className="container page-fatal">
            <ErrorState error={fatal} onRetry={() => location.reload()} />
          </div>
        ) : (
          <Suspense fallback={<div className="page-loading"><Loading /></div>}>
            <Outlet />
          </Suspense>
        )}
      </main>
      <Footer />
    </>
  );
}
