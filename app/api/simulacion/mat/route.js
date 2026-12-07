import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/current-user';
import { getTramites, recordMatSimulation } from '../../../../lib/db';

const cell = (value) => `"${String(value ?? '').replaceAll('"','""')}"`;
export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({error:'No autenticado.'},{status:401});
  if (user.rol !== 'matricula') return NextResponse.json({error:'Solo Matrícula puede ejecutar la simulación MAT.'},{status:403});
  const { mode = 'all_success' } = await req.json().catch(() => ({}));
  if (!['all_success','with_observations'].includes(mode)) return NextResponse.json({error:'Modo de simulación inválido.'},{status:400});
  try {
    const approved = (await getTramites(user)).filter((tramite) => tramite.estado === 'Aprobada');
    if (!approved.length) return NextResponse.json({error:'No hay solicitudes aprobadas para enviar a MAT.'},{status:409});
    const response = approved.map((tramite,index) => {
      const observed = mode === 'with_observations' && (index === 0 || index % 3 === 0);
      return { id:tramite.id, codigo:tramite.codigo, curso:tramite.curso, resultado:observed ? 'OBSERVADA' : 'EJECUTADA', observacion:observed ? 'La sección no coincide con la programación de matrícula de prueba.' : 'Inscripción simulada correctamente.' };
    });
    const id = randomUUID();
    await recordMatSimulation({id,actor:user,mode,response});
    const csv = [
      ['id','codigo','curso','resultado','observacion'],
      ...response.map((row) => [row.id,row.codigo,row.curso,row.resultado,row.observacion]),
    ].map((row) => row.map(cell).join(',')).join('\r\n');
    const filename = `respuesta-mat-simulada-${id.slice(0,8)}.csv`;
    return new Response(`\uFEFF${csv}`,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="${filename}"`,'Cache-Control':'no-store','X-MAT-Simulation-Id':id}});
  } catch (error) {
    console.error('MAT simulation failed',error);
    return NextResponse.json({error:'No se pudo generar la respuesta simulada de MAT.'},{status:500});
  }
}
