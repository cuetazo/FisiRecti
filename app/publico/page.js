import Link from 'next/link';
import { getPublicSummary } from '../../lib/db';
import { Icon, Badge } from '../../components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Avance público · Rectificaciones FISI' };

export default async function Publico() {
  const summary = await getPublicSummary();
  const tramites = Object.values(summary).reduce((sum, value) => sum + value, 0);
  const states = [['Registrada', 'inbox'], ['En revisión', 'rate_review'], ['Aprobada', 'task_alt'], ['Ejecutada', 'done_all'], ['Cerrada', 'verified'], ['Rechazada', 'cancel']];
  return <main className="public-page"><header className="public-header"><Link href="/login" className="brand"><span className="brand-mark"><Icon n="account_balance" /></span><span><b>FISI App</b><small>Rectificaciones · UNMSM</small></span></Link><span className="public-label"><Icon n="public"/> Resumen público</span></header><div className="public-content"><span className="eyebrow">UNMSM · FACULTAD DE INGENIERÍA DE SISTEMAS E INFORMÁTICA</span><h1>Avance de rectificaciones</h1><p className="public-lead">Resumen agregado del proceso para el periodo académico 2026-II.</p><section className="public-summary-grid">{states.map(([name, icon]) => <article className="public-summary-tile" key={name}><span className="metric-icon indigo"><Icon n={icon}/></span><span>{name}</span><b>{String(summary[name] || 0).padStart(2, '0')}</b></article>)}</section><section className="public-progress"><div><div><b>Solicitudes recibidas</b><span>{tramites}</span></div><div className="progress-track"><span style={{ width: `${tramites ? ((summary.Cerrada || 0) + (summary.Ejecutada || 0)) / tramites * 100 : 0}%` }}/></div><small>El indicador refleja los trámites concluidos o ejecutados.</small></div></section><div className="privacy-note"><Icon n="lock"/>Este resumen no presenta nombres, códigos, cursos ni datos de contacto.</div><footer>FISI App · Primera etapa: Rectificaciones · UNMSM</footer></div></main>;
}
