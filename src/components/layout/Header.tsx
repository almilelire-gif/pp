import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import { useToast } from '../ui/Toast';
import { Avatar } from '../ui/Avatar';
import { Logo } from './Logo';

export const NAV = [
  { to: '/novedades', label: 'Novedades' },
  { to: '/combates', label: 'Combates' },
  { to: '/clasificacion', label: 'Clasificación' },
  { to: '/records', label: 'Récords' },
  { to: '/entrenadores', label: 'Entrenadores' },
  { to: '/torneos', label: 'Torneos' },
];

export function Header() {
  const { user, isMember, auth, playersById } = useLeague();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const toast = useToast();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!accountOpen) return;
    const close = (e: MouseEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAccountOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [accountOpen]);

  const player = user?.member?.playerId ? playersById.get(user.member.playerId) : null;

  return (
    <header className="site-header" data-scrolled={scrolled || menuOpen ? '' : undefined}>
      <div className="site-header__inner container">
        <Link to="/" className="site-header__brand" aria-label="Hierba Alta, inicio">
          <Logo />
        </Link>

        <nav className="site-nav" aria-label="Principal">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="site-nav__link">
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="site-header__actions">
          {isMember && (
            <>
              <Link to="/jornada" className="btn btn--glass btn--s site-header__publish">
                Apuntar jornada
              </Link>
              <Link to="/publicar" className="btn btn--primary btn--s site-header__publish">
                Publicar
              </Link>
            </>
          )}
          {user ? (
            <div className="account" ref={accountRef}>
              <button
                type="button"
                className="account__btn"
                aria-expanded={accountOpen}
                aria-haspopup="true"
                onClick={() => setAccountOpen((o) => !o)}
              >
                {player ? <Avatar player={player} size="s" /> : <span className="avatar avatar--s">{user.displayName[0]}</span>}
                <span className="sr-only">Tu cuenta</span>
              </button>
              {accountOpen && (
                <div className="account__menu" role="menu">
                  <p className="account__name">{user.displayName}</p>
                  <p className="account__role">
                    {user.member ? (user.member.role === 'admin' ? 'Admin de la liga' : 'Miembro de la liga') : 'Sin permiso para publicar'}
                  </p>
                  {player && (
                    <Link role="menuitem" className="account__item" to={`/entrenadores/${player.id}`} onClick={() => setAccountOpen(false)}>
                      Mi ficha
                    </Link>
                  )}
                  {isMember && (
                    <>
                      <Link role="menuitem" className="account__item" to="/jornada" onClick={() => setAccountOpen(false)}>
                        Apuntar jornada
                      </Link>
                      <Link role="menuitem" className="account__item" to="/publicar" onClick={() => setAccountOpen(false)}>
                        Publicar novedad
                      </Link>
                    </>
                  )}
                  {user.member?.role === 'admin' && (
                    <Link role="menuitem" className="account__item" to="/admin" onClick={() => setAccountOpen(false)}>
                      Administración
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    className="account__item"
                    onClick={async () => {
                      await auth?.signOut();
                      toast('Sesión cerrada', 'info');
                    }}
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/entrar" state={{ from: location.pathname }} className="btn btn--glass btn--s">
              Entrar
            </Link>
          )}
          <button
            type="button"
            className="menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="sr-only">{menuOpen ? 'Cerrar menú' : 'Abrir menú'}</span>
            <span className="menu-btn__bars" aria-hidden="true" />
          </button>
        </div>
      </div>

      <nav id="mobile-nav" className="mobile-nav" data-open={menuOpen ? '' : undefined} aria-label="Principal (móvil)" hidden={!menuOpen}>
        <NavLink to="/" end className="mobile-nav__link">Inicio</NavLink>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className="mobile-nav__link">
            {n.label}
          </NavLink>
        ))}
        {isMember && <NavLink to="/jornada" className="mobile-nav__link">Apuntar jornada</NavLink>}
        {user?.member?.role === 'admin' && <NavLink to="/admin" className="mobile-nav__link">Administración</NavLink>}
        {isMember && <NavLink to="/publicar" className="mobile-nav__link">Publicar novedad</NavLink>}
      </nav>
    </header>
  );
}
