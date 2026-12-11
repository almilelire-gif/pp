import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmptyState } from '../../components/ui/States';
import { Tabs } from '../../components/ui/Tabs';
import { useLeague } from '../../data/LeagueProvider';
import type { AccessRequest, Member } from '../../data/types';
import { MembersPanel, RequestsPanel } from './PeoplePanels';
import { PlayersPanel } from './PlayersPanel';
import { TournamentsPanel } from './TournamentsPanel';

type Tab = 'solicitudes' | 'miembros' | 'torneos' | 'entrenadores';

/** Panel de administración: solo admins (las reglas de Firestore imponen lo mismo). */
export default function AdminPage() {
  const { user, repo } = useLeague();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('seccion') as Tab) || 'solicitudes';
  const [requests, setRequests] = useState<AccessRequest[] | null>(null);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = user?.member?.role === 'admin';

  useEffect(() => {
    if (!repo || !isAdmin) return;
    const onError = (e: Error) => setError(e.message);
    const a = repo.subscribeAccessRequests(setRequests, onError);
    const b = repo.subscribeMembers(setMembers, onError);
    return () => { a(); b(); };
  }, [repo, isAdmin]);

  if (!isAdmin) {
    return (
      <>
        <PageHeader title="Administración" seed={12} />
        <section className="container narrow section-pad">
          <EmptyState title="Esta parte es solo para admins">Si necesitas cambiar algo, pídeselo a quien administre la liga.</EmptyState>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Administración" lead="Quién puede apuntar y publicar, los torneos y las fichas de los entrenadores." biome="volcano" seed={12} />
      <section className="container section-pad admin">
        <Tabs<Tab>
          label="Secciones"
          value={tab}
          onChange={(v) => setParams({ seccion: v }, { replace: true })}
          panelId="admin-panel"
          items={[
            { value: 'solicitudes', label: 'Solicitudes', count: requests?.length || undefined },
            { value: 'miembros', label: 'Miembros' },
            { value: 'torneos', label: 'Torneos' },
            { value: 'entrenadores', label: 'Entrenadores' },
          ]}
        />
        {error && <p className="field__error" role="alert">No se han podido cargar los datos de administración: {error}</p>}
        <div id="admin-panel" className="admin__panel">
          {tab === 'solicitudes' && <RequestsPanel requests={requests} />}
          {tab === 'miembros' && <MembersPanel members={members} />}
          {tab === 'torneos' && <TournamentsPanel />}
          {tab === 'entrenadores' && <PlayersPanel />}
        </div>
      </section>
    </>
  );
}
