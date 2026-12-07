import { NextResponse } from 'next/server';
import { bulkTransition } from '../../../../lib/db';
import { currentUser } from '../../../../lib/current-user';
export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error:'No autenticado.' },{status:401});
  if (user.rol !== 'escuela') return NextResponse.json({ error:'Solo Escuela puede resolver solicitudes.' },{status:403});
  const { items, estado } = await req.json();
  if (!Array.isArray(items) || !items.length || items.length > 200) return NextResponse.json({error:'Selecciona entre 1 y 200 solicitudes.'},{status:400});
  try { return NextResponse.json({ updated:await bulkTransition(items,estado,user) }); }
  catch (error) { return NextResponse.json({error:error.message},{status:409}); }
}
