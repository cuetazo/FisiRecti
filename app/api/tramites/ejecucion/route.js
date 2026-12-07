import { NextResponse } from 'next/server';
import readXlsxFile from 'read-excel-file/node';
import { parseCsv } from '../../../../lib/csv';
import { currentUser } from '../../../../lib/current-user';
import { importExecutions } from '../../../../lib/db';

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({error:'No autenticado.'},{status:401});
  if (user.rol !== 'matricula') return NextResponse.json({error:'Solo Matrícula puede importar ejecuciones.'},{status:403});
  const form = await req.formData(); const file = form.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') return NextResponse.json({error:'Selecciona un CSV o un Excel .xlsx.'},{status:400});
  if (file.size > 5*1024*1024) return NextResponse.json({error:'El archivo supera el límite de 5 MB.'},{status:413});
  try {
    const buffer = Buffer.from(await file.arrayBuffer()); let rows;
    if (/\.csv$/i.test(file.name)) rows = parseCsv(buffer.toString('utf8')).records;
    else {
      const [header = [], ...data] = await readXlsxFile(buffer);
      const headers = header.map((value) => String(value || '').trim().toLowerCase());
      rows = data.map((row) => Object.fromEntries(headers.map((key,index) => [key,String(row[index] ?? '').trim()])));
    }
    if (rows.length > 2000) return NextResponse.json({error:'El archivo supera el límite de 2000 filas.'},{status:400});
    const executions = rows.map((row) => ({ id:String(row.id || '').trim(), resultado:String(row.resultado || 'EJECUTADA').trim().toUpperCase(), observacion:String(row.observacion || '').trim() }));
    const ids = executions.map((row) => row.id);
    if (!ids.length || ids.some((id) => !id) || new Set(ids).size !== ids.length) return NextResponse.json({error:'El archivo debe incluir identificadores únicos en una columna id.'},{status:400});
    const imported = await importExecutions(executions,user,file.name);
    return NextResponse.json(imported);
  } catch (error) { return NextResponse.json({error:error.message || 'No se pudo procesar el archivo.'},{status:409}); }
}
