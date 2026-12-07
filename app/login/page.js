'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore, useReady } from '../../lib/store';
import { Icon, ThemeButton } from '../../components/ui';

export default function Login() {
  const { login, user } = useStore();
  const ready = useReady();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (ready && user) router.replace('/'); }, [ready, user, router]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await login(email, pass);
    setBusy(false);
    r.ok ? router.replace('/') : setErr(r.error);
  }
  async function demo(roleEmail) { setEmail(roleEmail); setPass('fisi2026'); setErr(''); setBusy(true); const r = await login(roleEmail, 'fisi2026'); setBusy(false); r.ok ? router.replace('/') : setErr(r.error); }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-8 relative">
      <div className="absolute top-4 right-4"><ThemeButton /></div>
      <form onSubmit={submit} className="card w-full max-w-md p-8 flex flex-col gap-4 text-center">
        <div className="w-16 h-16 rounded-xl bg-soft text-link flex items-center justify-center mx-auto"><Icon n="school" c="!text-[34px]" /></div>
        <div>
          <h1 className="text-2xl font-semibold">Seguimiento de rectificaciones</h1>
          <p className="text-sm text-text-2 mt-1">Facultad de Ingeniería de Sistemas e Informática · UNMSM</p>
        </div>
        {err && (
          <div role="alert" className="p-3 rounded-lg bg-danger-bg text-danger text-left flex gap-2 text-sm">
            <Icon n="error" c="!text-[20px]" /><div><p className="font-semibold">Acceso no autorizado</p><p>{err}</p></div>
          </div>
        )}
        <label className="text-left text-xs text-text-2 font-medium">Correo institucional
          <input className="input mt-1" type="email" required placeholder="usuario@unmsm.edu.pe" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="text-left text-xs text-text-2 font-medium">Contraseña
          <input className="input mt-1" type="password" required value={pass} onChange={(e) => setPass(e.target.value)} /></label>
        <button className="btn" disabled={busy}><Icon n={busy ? 'sync' : 'mail'} c={busy ? 'animate-spin' : ''} />{busy ? 'Ingresando…' : 'Ingresar con correo institucional'}</button>
        <p className="text-xs text-text-2">Solo cuentas <b className="text-text">@unmsm.edu.pe</b></p>
        <p className="text-sm text-text-2">¿Primera vez? <Link href="/registro" className="text-link font-semibold hover:underline">Crear cuenta</Link></p>
        <div className="demo-access"><div><b>Explora la demo</b><small>Accesos de prueba · clave fisi2026</small></div><div className="demo-roles"><button type="button" onClick={() => demo('ana.ramos@unmsm.edu.pe')}>Alumno</button><button type="button" onClick={() => demo('escuela@unmsm.edu.pe')}>Escuela</button><button type="button" onClick={() => demo('matricula@unmsm.edu.pe')}>Matrícula</button><button type="button" onClick={() => demo('facultad@unmsm.edu.pe')}>Facultad</button></div></div>
      </form>
    </main>
  );
}
