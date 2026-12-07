'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '../../lib/store';
import { Shell, Icon } from '../../components/ui';

const TIPOS = [['Cambio de sección', 'sync_alt', 'Permuta de horario o sección con cupo disponible'], ['Retiro de asignatura', 'remove_done', 'Baja del registro sin perjuicio académico'], ['Ingreso por ampliación de vacante', 'group_add', 'Apertura extraordinaria según resolución de escuela']];
const CURSOS = ['Inteligencia Artificial', 'Sistemas Distribuidos', 'Ingeniería de Software II', 'Gestión de Proyectos TI'];
const SECS = ['Sec. 2 · Mg. Cárdenas (Lun-Mié 14:00-18:00)', 'Sec. 3 · Dr. Espinoza (Mar-Jue 08:00-12:00)'];

export default function Nuevo() {
  const add = useStore((s) => s.addTramite); const user = useStore((s) => s.user);
  const router = useRouter();
  const [f, setF] = useState({ tipo: TIPOS[0][0], curso: CURSOS[0], a: SECS[0], obs: '', ok: false });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (!f.ok) return setErr('Debes aceptar la declaración jurada.');
    const cambio = f.tipo === 'Cambio de sección';
    try {
      const id = await add({ tipo: f.tipo, curso: f.curso, de: f.tipo === 'Retiro de asignatura' || cambio ? 'Grupo 1' : '', a: f.tipo === 'Retiro de asignatura' ? '' : f.a.split(' · ')[0], observacion: f.obs });
      router.push(`/tramite/${id}`);
    } catch (error) { setErr(error.message); }
  }

  return (
    <Shell title="Nueva solicitud" back>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <section className="card flex flex-col gap-2">
          <h2 className="font-semibold flex gap-2 items-center"><Icon n="swap_horiz" c="text-primary" />1. Modalidad de trámite</h2>
          {TIPOS.map(([t, ic, d]) => (
            <button type="button" key={t} onClick={() => setF({ ...f, tipo: t })} className={`p-3 rounded-lg flex items-center gap-3 text-left border-2 ${f.tipo === t ? 'border-primary bg-soft' : 'border-border bg-surface-2'}`}>
              <Icon n={ic} c={f.tipo === t ? 'text-primary' : 'text-text-2'} /><div className="flex-1"><p className="text-sm font-medium">{t}</p><p className="text-xs text-text-2">{d}</p></div>
              <Icon n={f.tipo === t ? 'check_circle' : 'radio_button_unchecked'} c={f.tipo === t ? 'text-primary' : 'text-text-2'} />
            </button>
          ))}
        </section>

        <section className="card flex flex-col gap-3">
          <h2 className="font-semibold flex gap-2 items-center"><Icon n="school" c="text-primary" />2. Datos del curso</h2>
          <div className="rounded-lg bg-surface-2 p-3 text-xs text-text-2">Solicitante <b className="text-text">{user?.nombre}</b> · Código MAT <b className="font-mono text-text">{user?.codigo}</b></div>
          <label className="text-xs text-text-2 font-medium">Curso inscrito<select className="input mt-1" value={f.curso} onChange={set('curso')}>{CURSOS.map((c) => <option key={c}>{c}</option>)}</select></label>
          {f.tipo !== 'Retiro de asignatura' && <label className="text-xs text-text-2 font-medium">Sección destino<select className="input mt-1" value={f.a} onChange={set('a')}>{SECS.map((c) => <option key={c}>{c}</option>)}</select></label>}
          <label className="text-xs text-text-2 font-medium">Justificación (opcional) · {f.obs.length}/200<textarea className="input mt-1 h-auto py-2" rows={3} maxLength={200} value={f.obs} onChange={set('obs')} /></label>
        </section>

        <label className="card flex gap-3 items-start text-sm cursor-pointer">
          <input type="checkbox" className="mt-1 accent-[rgb(var(--primary))]" checked={f.ok} onChange={(e) => setF({ ...f, ok: e.target.checked })} />
          <span>Declaro bajo juramento que los datos corresponden a mi matrícula regular <b>2026-II</b>.</span>
        </label>
        {err && <p role="alert" className="p-3 rounded-lg bg-danger-bg text-danger text-sm">{err}</p>}
        <button className="btn"><Icon n="send" />Registrar trámite</button>
      </form>
    </Shell>
  );
}
