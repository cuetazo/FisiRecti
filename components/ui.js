'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useStore, useReady } from '../lib/store';

export const Icon = ({ n, c = '' }) => <span className={`material-symbols-outlined ${c}`}>{n}</span>;
export function ThemeSync() { const theme = useStore((s) => s.theme); const syncSession = useStore((s) => s.syncSession); const ready = useReady(); useEffect(() => { if (ready) { document.documentElement.classList.toggle('dark', theme === 'dark'); syncSession(); } }, [theme, ready, syncSession]); return null; }
export function ThemeButton() { const { theme, toggleTheme } = useStore(); return <button aria-label="Cambiar tema" onClick={toggleTheme} className="icon-button"><Icon n={theme === 'dark' ? 'light_mode' : 'dark_mode'} /></button>; }
const NAV = [['/', 'space_dashboard', 'Resumen'], ['/nuevo', 'add_circle', 'Nueva solicitud'], ['/?vista=solicitudes', 'assignment', 'Solicitudes'], ['/publico', 'public', 'Resumen público']];
export function Shell({ title, back, children }) {
  const { user, logout, sessionChecked } = useStore(); const ready = useReady(); const router = useRouter(); const path = usePathname();
  useEffect(() => { if (ready && sessionChecked && !user) router.replace('/login'); }, [ready, sessionChecked, user, router]);
  if (!ready || !sessionChecked || !user) return <main className="loading-screen">Preparando tu espacio…</main>;
  const role = user.rol || 'alumno';
  const staff = !['alumno', 'delegado'].includes(role);
  const nav = staff ? NAV.filter(([href]) => href !== '/nuevo') : NAV.filter(([href]) => href === '/' || href === '/nuevo');
  if (role === 'admin') nav.push(['/usuarios','manage_accounts','Usuarios']);
  const active = (href) => href === '/' ? path === '/' : href === '/nuevo' ? path === '/nuevo' : href === '/publico' ? path === '/publico' : path === href;
  const signOut = async () => { await logout(); router.replace('/login'); };
  return <div className="app-shell">
    <aside className="desktop-sidebar">
      <Link href="/" className="brand"><span className="brand-mark"><Icon n="account_balance" /></span><span><b>FISI App</b><small>Rectificaciones · UNMSM</small></span></Link>
      <div className="workspace-label">ESPACIO DE TRABAJO</div>
      <nav className="side-links">{nav.map(([href, ic, label]) => <Link key={label} href={href} className={active(href) ? 'side-link selected' : 'side-link'}><Icon n={ic} />{label}</Link>)}</nav>
      <div className="sidebar-bottom"><div className="role-chip"><span className="avatar">{user.nombre?.[0]}</span><span><b>{user.nombre}</b><small>{({ alumno: 'Alumno', delegado: 'Delegado', escuela: 'Escuela · Mesa de partes', matricula: 'Unidad de Matrícula', facultad: 'Facultad', admin: 'Administrador' })[role] || role}</small></span></div><button className="side-link" onClick={signOut}><Icon n="logout" />Cerrar sesión</button></div>
    </aside>
    <div className="app-main"><header className="topbar"><div className="topbar-title">{back && <button aria-label="Volver" className="icon-button" onClick={() => router.back()}><Icon n="arrow_back" /></button>}<div><span className="eyebrow">FISI APP / RECTIFICACIONES</span><h1>{title}</h1></div></div><div className="top-actions"><span className="period-pill"><span className="live-dot"/> Periodo 2026-II</span><ThemeButton /><span className="avatar desktop-avatar">{user.nombre?.[0]}</span></div></header>
    <main className="page-content">{children}</main>
    <nav className="mobile-nav">{nav.slice(0, role === 'admin' ? 5 : 4).map(([href, ic, label]) => <Link key={label} href={href} className={active(href) ? 'mobile-link active' : 'mobile-link'}><Icon n={ic} /><span>{label === 'Nueva solicitud' ? 'Nueva' : label === 'Resumen público' ? 'Público' : label}</span></Link>)}<button className="mobile-link" onClick={signOut}><Icon n="logout"/><span>Salir</span></button></nav></div>
  </div>;
}
export function Badge({ estado }) { const tone = estado === 'Cerrada' || estado === 'Completada' || estado === 'Ejecutada' ? 'green' : estado === 'Rechazada' ? 'red' : estado === 'Aprobada' ? 'blue' : estado === 'En revisión' ? 'amber' : 'neutral'; return <span className={`status-badge ${tone}`}><i />{estado}</span>; }
