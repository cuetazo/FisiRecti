'use client';
import { useEffect, useState } from 'react';
import { Shell, Icon } from '../../components/ui';
import { useStore } from '../../lib/store';

const ROLES = ['alumno','delegado','escuela','matricula','facultad','admin'];
export default function UsuariosPage() {
  const user = useStore((state) => state.user);
  const [users, setUsers] = useState([]); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState('');
  useEffect(() => {
    if (user?.rol !== 'admin') return;
    fetch('/api/users').then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setUsers(data); }).catch((err) => setError(err.message));
  }, [user]);
  async function update(id, changes) {
    setBusy(id); setError(''); setMessage('');
    try {
      const response = await fetch('/api/users',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,...changes})});
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setUsers((previous) => previous.map((item) => item.id === id ? {...item,...data} : item)); setMessage('Cambios guardados.');
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  return <Shell title="Administración de usuarios">
    {user?.rol !== 'admin' ? <section className="card"><h2>Acceso restringido</h2><p>Solo administración puede gestionar cuentas y roles.</p></section> : <>
      <div className="page-intro"><div><span className="eyebrow">ACCESO Y PERMISOS</span><h2>Usuarios del sistema</h2><p>Asigna roles institucionales y desactiva cuentas cuando corresponda.</p></div></div>
      {error && <p role="alert" className="p-3 rounded-lg bg-danger-bg text-danger text-sm">{error}</p>}{message && <p role="status" className="inline-success">{message}</p>}
      <section className="card table-card"><div className="table-scroll"><table><thead><tr><th>USUARIO</th><th>CÓDIGO</th><th>ROL</th><th>ESTADO</th></tr></thead><tbody>{users.map((item) => <tr key={item.id}><td><b>{item.nombre}</b><small>{item.email}</small></td><td>{item.codigo || '—'}</td><td><select className="input" value={item.rol} disabled={busy === item.id} onChange={(event) => update(item.id,{rol:event.target.value})}>{ROLES.map((role) => <option key={role} value={role}>{role}</option>)}</select></td><td><button className={item.active ? 'button-secondary' : 'button-primary'} disabled={busy === item.id || item.id === user.id} onClick={() => update(item.id,{active:!item.active})}><Icon n={item.active ? 'check_circle' : 'person_off'}/>{item.active ? 'Activa' : 'Desactivada'}</button></td></tr>)}</tbody></table>{!users.length && <p className="empty-note">Cargando usuarios…</p>}</div></section>
    </>}
  </Shell>;
}
