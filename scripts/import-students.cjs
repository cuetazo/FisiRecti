const { Pool } = require('pg');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(field.trim()); field = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = []; field = '';
    } else field += char;
  }
  if (quoted) throw new Error('CSV con comillas incompletas.');
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((value) => value.replace(/^\uFEFF/, '').trim().toLowerCase());
  return { headers, records: rows.slice(1).map((cells) => Object.fromEntries(headers.map((key, index) => [key, cells[index] || '']))) };
}

async function main() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const { headers, records } = parseCsv(input);
  const required = ['nombres', 'apellidos', 'codigo'];
  const missing = required.filter((key) => !headers.includes(key));
  if (missing.length) throw new Error(`Faltan columnas obligatorias: ${missing.join(', ')}.`);
  if (!records.length) throw new Error('El CSV no contiene alumnos.');

  const seen = new Set();
  const students = records.map((row, index) => {
    const codigo = String(row.codigo || '').trim();
    const nombre = `${String(row.nombres || '').trim()} ${String(row.apellidos || '').trim()}`.trim().replace(/\s+/g, ' ');
    const correo = String(row.correo || '').trim().toLowerCase() || null;
    if (!/^\d{8}$/.test(codigo)) throw new Error(`El código de la fila ${index + 2} debe tener 8 dígitos.`);
    if (!nombre || nombre.length < 3) throw new Error(`Falta el nombre en la fila ${index + 2}.`);
    if (seen.has(codigo)) throw new Error(`Hay códigos duplicados en el CSV (fila ${index + 2}).`);
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error(`Correo no válido en la fila ${index + 2}.`);
    seen.add(codigo);
    return { codigo, nombre, correo };
  });

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query(`CREATE TABLE IF NOT EXISTS student_roster (
      codigo text PRIMARY KEY, nombre text NOT NULL, correo text,
      source text NOT NULL DEFAULT 'csv', imported_at timestamptz NOT NULL DEFAULT now()
    )`);
    for (const student of students) {
      await db.query(`INSERT INTO student_roster(codigo,nombre,correo,source)
        VALUES($1,$2,$3,'estudiantes_fisi.csv')
        ON CONFLICT(codigo) DO UPDATE SET nombre=EXCLUDED.nombre,correo=EXCLUDED.correo,source=EXCLUDED.source,imported_at=now()`,
      [student.codigo, student.nombre, student.correo]);
    }
    await db.query('COMMIT');
    console.log(`Padrón actualizado: ${students.length} alumnos; correos en archivo: ${students.filter((student) => student.correo).length}.`);
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    db.release();
    await pool.end();
  }
}

main().catch((error) => { console.error(error.message); process.exit(1); });
