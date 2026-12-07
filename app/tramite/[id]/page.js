'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useStore } from '../../../lib/store';
import { Shell, Icon, Badge } from '../../../components/ui';

const PASOS = [['Registrada', 'Solicitud recibida y lista para revisión.'], ['En revisión', 'La Escuela revisa los requisitos y la disponibilidad.'], ['Aprobada', 'La Escuela registró su decisión.'], ['Ejecutada', 'Matrícula confirmó la ejecución en el SUM.'], ['Cerrada', 'Trámite concluido y verificado.']];

export default function Detalle() {
  const { id } = useParams();
  const { t, user, transition } = useStore((s) => ({ t: s.tramites.find((x) => x.id === decodeURIComponent(id)), user: s.user, transition: s.transition }));
  const [open, setOpen] = useState(false);

  return (
    <Shell title="Detalle de solicitud" back>
      {!t ? <p className="card text-sm text-text-2">No encontramos este trámite.</p> : (<>
        <section className="card flex flex-col gap-3">
          <div className="flex justify-between items-center"><Badge estado={t.estado} /><span className="text-xs font-mono bg-surface-2 px-2 py-0.5 rounded-md text-text-2">{t.id}</span></div>
          <div><p className="text-xs text-text-2">Trámite académico</p><h2 className="text-xl font-semibold">{t.tipo}</h2></div>
          <div className="bg-surface-2 rounded-lg p-3 flex justify-between items-center">
            <div><p className="font-semibold">{t.curso}</p>{t.de && <p className="text-sm text-text-2">{t.de} → <b className="text-primary">{t.a}</b></p>}</div>
            <div className="text-right text-xs text-text-2">Ciclo 2026-II<br /><b className="text-link">{t.creditos} créditos</b></div>
          </div>
        </section>

        {t.alerta && <div className="rounded-xl p-4 bg-warning-bg text-warning flex gap-3"><Icon n="warning" /><div><p className="font-semibold">Caso priorizado por riesgo</p><p className="text-sm opacity-90">{t.alerta}</p></div></div>}
        {t.estado === 'Rechazada' && <section className="card"><p className="font-semibold text-danger">Solicitud rechazada</p><p className="text-sm text-text-2 mt-1">Motivo: {t.motivo}. Puedes presentar un reclamo dentro del plazo indicado: {t.reclamoHasta || 'según calendario de la Escuela'}.</p>{['alumno','delegado'].includes(user?.rol || 'alumno') && <button className="btn mt-3" onClick={() => transition(t.id, 'En revisión', 'Reclamo presentado por el alumno')}>Presentar reclamo</button>}</section>}

        <section className="card bg-surface-2">
          <div className="flex justify-between items-center"><h4 className="font-semibold">¿Qué sigue en tu trámite?</h4><span className="text-xs text-link bg-surface rounded-full px-2 py-0.5">3-5 días hábiles</span></div>
          <div className="flex items-center gap-2 mt-3"><div className="flex-1 h-1.5 bg-surface rounded-full overflow-hidden"><div className="h-full bg-primary rounded-full" style={{ width: `${(t.paso / 5) * 100}%` }} /></div><span className="text-xs text-text-2">Etapa {t.paso} de 5</span></div>
        </section>

        <section className="card">
          <h3 className="font-semibold flex gap-2 items-center mb-4"><Icon n="timeline" c="text-primary" />Flujo de rectificación</h3>
          <ol className="relative flex flex-col gap-5 before:absolute before:left-[13px] before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
            {PASOS.map(([n, d], i) => {
              const done = i < t.paso - 1 || t.estado === 'Cerrada', cur = i === t.paso - 1 && t.estado !== 'Cerrada';
              return (
                <li key={n} className="relative flex gap-3">
                  <span className={`z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 ring-4 ring-surface ${done ? 'bg-success-bg text-success' : cur ? 'bg-primary text-on-primary' : 'bg-surface-2 text-text-2'}`}>
                    <Icon n={done ? 'check' : cur ? 'pending' : 'circle'} c="!text-[16px]" /></span>
                  <div><p className={`font-semibold ${cur ? 'text-primary' : done ? '' : 'text-text-2'}`}>{n}</p><p className="text-xs text-text-2">{i === 0 ? `${t.fecha} · ${d}` : d}</p></div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="card p-0 overflow-hidden">
          <button onClick={() => setOpen(!open)} className="w-full p-4 flex justify-between items-center text-left"><span className="font-semibold flex gap-2 items-center"><Icon n="history_edu" c="text-primary" />Historial de auditoría</span><Icon n={open ? 'expand_less' : 'expand_more'} /></button>
          {open && <div className="px-4 pb-4 text-sm text-text-2 flex flex-col gap-2">
            {(t.historial?.length ? t.historial : [{ estado: 'Registrada', usuario: 'Sistema', fecha: t.fecha, motivo: 'Solicitud recibida' }]).map((h, i) => <p key={i} className="bg-surface-2 rounded-lg p-3"><b className="text-text">{h.estado}</b><br />{h.usuario} · {h.fecha}<br/><span>{h.motivo}</span></p>)}
          </div>}
        </section>
      </>)}
    </Shell>
  );
}
