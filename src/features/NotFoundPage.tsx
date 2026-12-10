import { Link } from 'react-router';
import { PageHeader } from '../components/layout/PageHeader';

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="Aquí solo hay hierba alta" lead="Esta página no existe o ha cambiado de sitio." seed={404} />
      <section className="container narrow section-pad">
        <div className="actions">
          <Link to="/" className="btn btn--primary">Volver al inicio</Link>
          <Link to="/combates" className="btn btn--ghost">Buscar un combate</Link>
        </div>
      </section>
    </>
  );
}
