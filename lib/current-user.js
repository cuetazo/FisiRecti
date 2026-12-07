import { getSessionId } from './auth';
import { query } from './db';

export async function currentUser() {
  const id = await getSessionId();
  if (!id) return null;
  const result = await query('SELECT id,nombre,email,codigo,escuela,rol,telefono,consentimiento,avisos_email AS "avisosEmail",avisos_whatsapp AS "avisosWhatsapp" FROM users WHERE id=$1 AND active=true', [id]);
  return result.rows[0] || null;
}
