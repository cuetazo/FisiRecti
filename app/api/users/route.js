import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/current-user';
import { query } from '../../../lib/db';

const roles = ['alumno','delegado','escuela','matricula','facultad','admin'];
export async function GET() {
  const actor = await currentUser();
  if (!actor) return NextResponse.json({error:'No autenticado.'},{status:401});
  if (actor.rol !== 'admin') return NextResponse.json({error:'Solo administración puede gestionar usuarios.'},{status:403});
  const result = await query('SELECT id,nombre,email,codigo,escuela,rol,active,created_at FROM users ORDER BY created_at DESC');
  return NextResponse.json(result.rows);
}
export async function PATCH(req) {
  const actor = await currentUser();
  if (!actor) return NextResponse.json({error:'No autenticado.'},{status:401});
  if (actor.rol !== 'admin') return NextResponse.json({error:'Solo administración puede gestionar usuarios.'},{status:403});
  const { id, rol, active } = await req.json();
  if (!id || (rol !== undefined && !roles.includes(rol)) || (active !== undefined && typeof active !== 'boolean')) return NextResponse.json({error:'Rol o estado de usuario inválido.'},{status:400});
  if (id === actor.id && active === false) return NextResponse.json({error:'No puedes desactivar tu propia cuenta.'},{status:409});
  if (id === actor.id && rol && rol !== 'admin') return NextResponse.json({error:'No puedes quitarte tu propio rol administrador.'},{status:409});
  if (rol && rol !== 'admin') {
    const current = await query('SELECT rol,active FROM users WHERE id=$1',[id]);
    if (current.rows[0]?.rol === 'admin' && current.rows[0].active) {
      const count = await query("SELECT count(*)::int AS total FROM users WHERE rol='admin' AND active=true");
      if (count.rows[0].total < 2) return NextResponse.json({error:'Debe permanecer al menos una cuenta administradora activa.'},{status:409});
    }
  }
  if (active === false) {
    const found = await query('SELECT rol,active FROM users WHERE id=$1',[id]);
    if (found.rows[0]?.rol === 'admin' && found.rows[0].active) {
      const count = await query("SELECT count(*)::int AS total FROM users WHERE rol='admin' AND active=true");
      if (count.rows[0].total < 2) return NextResponse.json({error:'Debe permanecer al menos una cuenta administradora activa.'},{status:409});
    }
  }
  const result = await query(`UPDATE users SET rol=coalesce($2,rol),active=coalesce($3,active) WHERE id=$1
    RETURNING id,nombre,email,codigo,escuela,rol,active`,[id,rol ?? null,active ?? null]);
  if (!result.rowCount) return NextResponse.json({error:'No existe ese usuario.'},{status:404});
  return NextResponse.json(result.rows[0]);
}
