import { NextResponse } from 'next/server';
import { createTramite, getTramites, updateTramite } from '../../../lib/db';
import { currentUser } from '../../../lib/current-user';

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  return NextResponse.json(await getTramites(user));
}
export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  if (!['alumno','delegado'].includes(user.rol)) return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
  const body = await req.json();
  if (!body.tipo || !body.curso || !body.periodo) return NextResponse.json({ error: 'Completa tipo, curso y periodo.' }, { status: 400 });
  const id = `MAT-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
  const data = { ...body, id, userId: user.id, alumno: user.nombre, codigo: user.codigo, estado: 'Registrada', paso: 1, periodo: body.periodo, creditos: 4, fecha: new Date().toLocaleDateString('es-PE'), actualizado: 'Ahora · Sistema', motivo: '', alerta: '', historial: [{ estado: 'Registrada', usuario: user.nombre, fecha: new Date().toLocaleString('es-PE'), motivo: 'Solicitud recibida' }] };
  return NextResponse.json(await createTramite(data, user), { status: 201 });
}
export async function PATCH(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  const { id, estado, motivo } = await req.json();
  const roles = { 'En revisión': ['escuela','alumno','delegado'], Aprobada: ['escuela'], Rechazada: ['escuela'], Ejecutada: ['matricula'], Cerrada: ['matricula','facultad'] };
  if (!roles[estado]?.includes(user.rol)) return NextResponse.json({ error: 'Tu rol no puede realizar esta acción.' }, { status: 403 });
  if (!String(motivo || '').trim()) return NextResponse.json({ error: 'El motivo es obligatorio.' }, { status: 400 });
  const isOwnClaim = ['alumno','delegado'].includes(user.rol);
  const allowed = { Registrada: ['En revisión'], 'En revisión': ['Aprobada','Rechazada'], Rechazada: ['En revisión'], Aprobada: ['Ejecutada'], Ejecutada: ['Cerrada'] };
  const result = await updateTramite(id, (old) => {
    if (isOwnClaim && (estado !== 'En revisión' || old.estado !== 'Rechazada' || old.userId !== user.id || (old.reclamoHasta && Date.now() > new Date(old.reclamoHasta).getTime()))) return null;
    if (!allowed[old.estado]?.includes(estado)) return null;
    const stamp = new Date().toLocaleString('es-PE');
    return { ...old, estado, motivo: motivo.trim(), alerta:'', reclamoHasta: estado === 'Rechazada' ? new Date(Date.now() + Number(process.env.CLAIM_DAYS || 10) * 86400000).toISOString() : old.reclamoHasta, paso: ({ Registrada: 1, 'En revisión': 2, Aprobada: 3, Rechazada: 2, Ejecutada: 4, Cerrada: 5 })[estado] || old.paso, actualizado: `Ahora · ${user.nombre}`, historial: [...(old.historial || []), { estado, usuario: `${user.nombre} · ${user.rol}`, fecha: stamp, motivo: motivo.trim() }] };
  }, user);
  if (!result) return NextResponse.json({ error: 'No existe el trámite o la transición no está permitida.' }, { status: 409 });
  return NextResponse.json(result);
}
