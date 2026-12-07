import { NextResponse } from 'next/server';
import { getTramites } from '../../../../lib/db';
import { currentUser } from '../../../../lib/current-user';
const cell = (value) => `"${String(value ?? '').replaceAll('"','""')}"`;
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error:'No autenticado.' }, { status:401 });
  if (!['escuela','matricula'].includes(user.rol)) return NextResponse.json({ error:'No autorizado.' }, { status:403 });
  const rows = (await getTramites(user)).filter((item) => item.estado === 'Aprobada');
  const csv = [['id','codigo','alumno','periodo','tipo','curso','estado'], ...rows.map((item) => [item.id,item.codigo,item.alumno,item.periodo,item.tipo,item.curso,item.estado])].map((row) => row.map(cell).join(',')).join('\r\n');
  return new Response(`\uFEFF${csv}`, { headers:{ 'Content-Type':'text/csv; charset=utf-8', 'Content-Disposition':'attachment; filename="solicitudes-aprobadas.csv"', 'Cache-Control':'no-store' } });
}
