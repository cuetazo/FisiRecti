'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore, useReady } from '../../lib/store';
import { Icon, ThemeButton } from '../../components/ui';

const ESCUELAS = ['Ingeniería de Software', 'Ingeniería de Sistemas'];

export default function Registro() {
  const { register, user } = useStore();
  const ready = useReady();
  const router = useRouter();
  const [f, setF] = useState({ nombre: '', email: '', codigo: '', telefono: '', escuela: ESCUELAS[0], password: '', confirm: '', consentimiento: false, avisosWhatsapp: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { if (ready && user) router.replace('/'); }, [ready, user, router]);

  async function submit(e) {
    e.preventDefault();
    if (f.password !== f.confirm) return setErr('Las contraseñas no coinciden.');
    setBusy(true); setErr('');
    const { confirm, ...data } = f;
    const r = await register(data);
    setBusy(false);
    r.ok ? router.replace('/') : setErr(r.error);
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-8 relative">
      <div className="absolute top-4 right-4"><ThemeButton /></div>
      <form onSubmit={submit} className="card w-full max-w-md p-8 flex flex-col gap-3 text-center">
        <div className="w-14 h-14 rounded-xl bg-soft text-link flex items-center justify-center mx-auto"><Icon n="person_add" c="!text-[30px]" /></div>
        <div><h1 className="text-2xl font-semibold">Crear cuenta</h1><p className="text-sm text-text-2 mt-1">Usa tu correo institucional @unmsm.edu.pe</p></div>
        {err && <div role="alert" className="p-3 rounded-lg bg-danger-bg text-danger text-left flex gap-2 text-sm"><Icon n="error" c="!text-[20px]" /><p>{err}</p></div>}
        <label className="text-left text-xs text-text-2 font-medium">Nombre completo<input className="input mt-1" required value={f.nombre} onChange={set('nombre')} /></label>
        <label className="text-left text-xs text-text-2 font-medium">Correo institucional<input className="input mt-1" type="email" required placeholder="usuario@unmsm.edu.pe" value={f.email} onChange={set('email')} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-left text-xs text-text-2 font-medium">Código (8 dígitos)<input className="input mt-1 font-mono" required inputMode="numeric" maxLength={8} value={f.codigo} onChange={set('codigo')} /></label>
          <label className="text-left text-xs text-text-2 font-medium">Escuela<select className="input mt-1" value={f.escuela} onChange={set('escuela')}>{ESCUELAS.map((e) => <option key={e}>{e}</option>)}</select></label>
        </div>
        <label className="text-left text-xs text-text-2 font-medium">Teléfono para avisos<input className="input mt-1" type="tel" required placeholder="+51 987 654 321" value={f.telefono} onChange={set('telefono')} /></label>
        <label className="flex gap-2 items-start text-left text-xs text-text-2"><input type="checkbox" className="mt-0.5 accent-[rgb(var(--primary))]" checked={f.consentimiento} onChange={(e) => setF({ ...f, consentimiento: e.target.checked })}/><span>Acepto el tratamiento de mis datos personales para gestionar la rectificación y recibir avisos por correo electrónico. <b className="text-danger">Obligatorio</b></span></label>
        <label className="flex gap-2 items-start text-left text-xs text-text-2"><input type="checkbox" className="mt-0.5 accent-[rgb(var(--primary))]" checked={f.avisosWhatsapp} onChange={(e) => setF({ ...f, avisosWhatsapp: e.target.checked })}/><span>Acepto recibir notificaciones de mi trámite por WhatsApp. Es opcional y puedo dejarlo desactivado.</span></label>
        <label className="text-left text-xs text-text-2 font-medium">Contraseña (mín. 10)<input className="input mt-1" type="password" required minLength={10} value={f.password} onChange={set('password')} /></label>
        <label className="text-left text-xs text-text-2 font-medium">Confirmar contraseña<input className="input mt-1" type="password" required value={f.confirm} onChange={set('confirm')} /></label>
        <button className="btn mt-1" disabled={busy}><Icon n={busy ? 'sync' : 'how_to_reg'} c={busy ? 'animate-spin' : ''} />{busy ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        <p className="text-sm text-text-2">¿Ya tienes cuenta? <Link href="/login" className="text-link font-semibold hover:underline">Iniciar sesión</Link></p>
      </form>
    </main>
  );
}
