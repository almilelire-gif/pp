import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './components/layout/Layout';
import { ToastProvider } from './components/ui/Toast';
import { LeagueProvider } from './data/LeagueProvider';
import { RequireMember } from './features/auth/RequireMember';
import { HomePage } from './features/home/HomePage';

// La portada va en el bundle principal; el resto de páginas se cargan al visitarlas.
const PostsPage = lazy(() => import('./features/posts/PostsPage'));
const PostDetailPage = lazy(() => import('./features/posts/PostDetailPage'));
const PostEditorPage = lazy(() => import('./features/posts/PostEditorPage'));
const MatchesPage = lazy(() => import('./features/matches/MatchesPage'));
const StandingsPage = lazy(() => import('./features/standings/StandingsPage'));
const RecordsPage = lazy(() => import('./features/records/RecordsPage'));
const TournamentsPage = lazy(() => import('./features/tournaments/TournamentsPage'));
const TournamentPage = lazy(() => import('./features/tournaments/TournamentPage'));
const MatchdayPage = lazy(() => import('./features/matches/MatchdayPage'));
const PlayersPage = lazy(() => import('./features/players/PlayersPage'));
const PlayerPage = lazy(() => import('./features/players/PlayerPage'));
const AdminPage = lazy(() => import('./features/admin/AdminPage'));
const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const NotFoundPage = lazy(() => import('./features/NotFoundPage'));

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'novedades', element: <PostsPage /> },
      { path: 'novedades/:id', element: <PostDetailPage /> },
      { path: 'novedades/:id/editar', element: <RequireMember><PostEditorPage /></RequireMember> },
      { path: 'publicar', element: <RequireMember><PostEditorPage /></RequireMember> },
      { path: 'combates', element: <MatchesPage /> },
      { path: 'jornada', element: <RequireMember><MatchdayPage /></RequireMember> },
      { path: 'clasificacion', element: <StandingsPage /> },
      { path: 'records', element: <RecordsPage /> },
      { path: 'torneos', element: <TournamentsPage /> },
      { path: 'torneos/:id', element: <TournamentPage /> },
      { path: 'entrenadores', element: <PlayersPage /> },
      { path: 'entrenadores/:id', element: <PlayerPage /> },
      { path: 'admin', element: <RequireMember><AdminPage /></RequireMember> },
      { path: 'entrar', element: <LoginPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return (
    <LeagueProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </LeagueProvider>
  );
}
