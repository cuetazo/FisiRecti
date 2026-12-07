import { NextResponse } from 'next/server';
import readXlsxFile from 'read-excel-file/node';
import { importTramites } from '../../../../lib/db';
import { currentUser } from '../../../../lib/current-user';
import { parseCsv } from '../../../../lib/csv';

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  if (!['escuela','matricula'].includes(user.rol)) return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
  const contentType = req.headers.get('content-type') || '';
  let file; let rows; let filename = 'import.csv';
  if (contentType.includes('application/json')) {
    const body = await req.json(); rows = body.rows; filename = body.filename || filename;
    if (!Array.isArray(rows) || rows.length > 2000) return NextResponse.json({ error: 'El lote debe contener hasta 2000 filas.' }, { status: 400 });
  } else {
    const form = await req.formData(); file = form.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') return NextResponse.json({ error: 'Selecciona un archivo CSV o Excel.' }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'El archivo supera el límite de 5 MB.' }, { status: 413 });
  }
  try {
    if (!rows) {
      filename = file.name;
      const buffer = Buffer.from(await file.arrayBuffer());
      if (/\.csv$/i.test(file.name)) {
        const parsed = parseCsv(buffer.toString('utf8'));
        rows = parsed.records;
      } else {
        const [headerRow = [], ...dataRows] = await readXlsxFile(buffer);
        const headers = headerRow.map((value) => String(value || '').trim().toLowerCase());
        rows = dataRows.map((row) => Object.fromEntries(headers.map((header, index) => [header, String(row[index] ?? '').trim()])));
      }
    }
    if (rows.length > 2000) return NextResponse.json({ error: 'El archivo supera el límite de 2000 filas.' }, { status: 400 });
    rows = rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key.toLowerCase().trim(), value])));
    const headers = rows.length ? Object.keys(rows[0]) : [];
    const missing = ['id','codigo','curso'].filter((key) => !headers.includes(key));
    if (missing.length) return NextResponse.json({ error: `Faltan columnas obligatorias: ${missing.join(', ')}.` }, { status: 400 });
    const invalid = rows.findIndex((row) => !row.id || !/^\d{8}$/.test(String(row.codigo).trim()) || !String(row.curso || '').trim());
    if (invalid >= 0) return NextResponse.json({ error: `Fila ${invalid + 2}: se requiere identificador, código de alumno de 8 dígitos y curso.` }, { status: 400 });
    const normalized = rows.map((r) => ({ id:String(r.id).trim(), codigo:String(r.codigo).trim(), alumno:String(r.alumno || ''), periodo:String(r.periodo || '2026-II'), tipo:String(r.tipo || 'Rectificación'), curso:String(r.curso).trim(), de:String(r.de || ''), a:String(r.a || ''), estado:'Registrada', paso:1, fecha:new Date().toLocaleDateString('es-PE'), actualizado:'Ahora · Importación', historial:[{ estado:'Registrada', usuario:user.nombre, fecha:new Date().toLocaleString('es-PE'), motivo:'Importada desde archivo' }] }));
    const inserted = await importTramites(normalized, user, filename);
    return NextResponse.json({ imported: inserted, duplicates: rows.length - inserted });
  } catch (error) {
    console.error('import failed', error);
    return NextResponse.json({ error: 'No se pudo procesar el archivo. Verifica que sea un CSV o Excel válido.' }, { status: 400 });
  }
}
