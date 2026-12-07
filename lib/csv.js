/** Parse a comma-separated file, honoring quoted fields and escaped quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push(field.trim());
      field = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error('El archivo contiene un campo entrecomillado sin cerrar.');
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  if (!rows.length) return { headers: [], records: [] };

  const headers = rows[0].map((header) => header.replace(/^\uFEFF/, '').trim().toLowerCase());
  const records = rows.slice(1).map((cells) => Object.fromEntries(
    headers.map((header, index) => [header, cells[index] || ''])
  ));
  return { headers, records };
}
