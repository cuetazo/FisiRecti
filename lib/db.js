import { Pool } from 'pg';
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';

const globalForPg = globalThis;
const pool = globalForPg.pgPool || new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://fisi:fisi@localhost:5432/fisi' });
if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;

let schemaPromise;
export async function ensureSchema() {
  if (!schemaPromise) schemaPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id text PRIMARY KEY, nombre text NOT NULL, email text UNIQUE NOT NULL,
        password_hash text NOT NULL, codigo text UNIQUE, escuela text, rol text NOT NULL DEFAULT 'alumno',
        telefono text, consentimiento boolean NOT NULL DEFAULT false, avisos_email boolean NOT NULL DEFAULT true,
        avisos_whatsapp boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
        active boolean NOT NULL DEFAULT true
      );
      CREATE TABLE IF NOT EXISTS student_roster (
        codigo text PRIMARY KEY, nombre text NOT NULL, correo text,
        source text NOT NULL DEFAULT 'csv', imported_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS tramites (
        id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id), data jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS tramites_user_id_idx ON tramites(user_id);
      CREATE TABLE IF NOT EXISTS audit_events (
        id bigserial PRIMARY KEY, tramite_id text NOT NULL REFERENCES tramites(id),
        actor_id text, event_type text NOT NULL, payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS import_batches (
        id bigserial PRIMARY KEY, actor_id text NOT NULL, filename text NOT NULL,
        row_count integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS notification_outbox (
        id bigserial PRIMARY KEY, recipient text NOT NULL, subject text NOT NULL, body text NOT NULL,
        status text NOT NULL DEFAULT 'pending', attempts integer NOT NULL DEFAULT 0,
        available_at timestamptz NOT NULL DEFAULT now(), last_error text, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS whatsapp_outbox (
        id bigserial PRIMARY KEY, tramite_id text, recipient text NOT NULL, subject text NOT NULL, body text NOT NULL,
        status text NOT NULL DEFAULT 'pending', attempts integer NOT NULL DEFAULT 0,
        available_at timestamptz NOT NULL DEFAULT now(), last_error text, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS whatsapp_outbox_pending_idx ON whatsapp_outbox(status,available_at,id);
      CREATE TABLE IF NOT EXISTS mat_simulations (
        id text PRIMARY KEY, actor_id text NOT NULL REFERENCES users(id), mode text NOT NULL,
        request_count integer NOT NULL, response jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'audit_events is append-only'; END; $$;
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='audit_events_immutable') THEN
          CREATE TRIGGER audit_events_immutable BEFORE UPDATE OR DELETE ON audit_events
          FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();
        END IF;
      END $$;
    `);
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true');
    const count = await pool.query('SELECT count(*)::int AS count FROM users');
    if (!count.rows[0].count) {
      const dataDir = path.join(process.cwd(), 'data');
      const users = JSON.parse(await fs.readFile(path.join(dataDir, 'users.json'), 'utf8'));
      for (const user of users) {
        const { password = 'fisi2026', ...fields } = user;
        await pool.query(`INSERT INTO users (id,nombre,email,password_hash,codigo,escuela,rol,telefono,consentimiento)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
          [fields.id, fields.nombre, fields.email.toLowerCase(), await bcrypt.hash(password, 10), fields.codigo || null, fields.escuela || '', fields.rol || 'alumno', fields.telefono || '', Boolean(fields.consentimiento)]);
      }
      const tramites = JSON.parse(await fs.readFile(path.join(dataDir, 'tramites.json'), 'utf8'));
      for (const tramite of tramites) {
        await pool.query(`INSERT INTO users(id,nombre,email,password_hash,codigo,escuela,rol,consentimiento)
          VALUES($1,$2,$3,$4,$5,$6,'alumno',true) ON CONFLICT DO NOTHING`,
          [tramite.userId, tramite.alumno || 'Alumno de demostración', `${tramite.userId}@demo.unmsm.edu.pe`, await bcrypt.hash('disabled-demo-account', 10), tramite.codigo || null, 'Ingeniería de Software']);
      }
      for (const tramite of tramites) {
        await pool.query('INSERT INTO tramites(id,user_id,data) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [tramite.id, tramite.userId, tramite]);
      }
    }
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const adminEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
      const existing = await pool.query('SELECT 1 FROM users WHERE email=$1',[adminEmail]);
      if (!existing.rowCount) await pool.query(`INSERT INTO users(id,nombre,email,password_hash,escuela,rol,consentimiento)
        VALUES($1,'Administrador FISI',$2,$3,'FISI','admin',true)`, [`admin-${Date.now()}`,adminEmail,await bcrypt.hash(process.env.ADMIN_PASSWORD,12)]);
    }
  })().catch((error) => { schemaPromise = null; throw error; });
  return schemaPromise;
}

export async function query(...args) { await ensureSchema(); return pool.query(...args); }
const mapUser = ({ password_hash, avisos_email, avisos_whatsapp, ...user }) => ({ ...user, avisosEmail: avisos_email, avisosWhatsapp: avisos_whatsapp });
export async function findUserByEmail(email) { const r = await query('SELECT * FROM users WHERE email=$1 AND active=true', [email]); return r.rows[0] ? { ...mapUser(r.rows[0]), passwordHash: r.rows[0].password_hash } : null; }
export async function createUser(user, passwordHash) {
  const r = await query(`INSERT INTO users(id,nombre,email,password_hash,codigo,escuela,rol,telefono,consentimiento,avisos_whatsapp)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`, [user.id,user.nombre,user.email,passwordHash,user.codigo,user.escuela,user.rol,user.telefono,user.consentimiento,user.avisosWhatsapp]);
  return mapUser(r.rows[0]);
}
export async function getRosterRegistration(code) {
  const result = await query('SELECT codigo,nombre FROM student_roster WHERE codigo=$1', [code]);
  const roster = await query('SELECT count(*)::int AS count FROM student_roster');
  return { enabled: roster.rows[0].count > 0, student: result.rows[0] || null };
}
export async function getTramites(user, publicOnly = false) {
  const r = publicOnly || ['alumno','delegado'].includes(user?.rol || 'alumno')
    ? await query('SELECT data FROM tramites WHERE user_id=$1 ORDER BY created_at DESC', [user.id])
    : await query('SELECT data FROM tramites ORDER BY created_at DESC');
  return r.rows.map((row) => row.data);
}
export async function createTramite(data, actor) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO tramites(id,user_id,data) VALUES($1,$2,$3)', [data.id, actor.id, data]);
    await client.query('INSERT INTO audit_events(tramite_id,actor_id,event_type,payload) VALUES($1,$2,$3,$4)', [data.id, actor.id, 'created', { estado: data.estado, motivo: 'Solicitud recibida' }]);
    await client.query('COMMIT');
    return data;
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
async function enqueueWhatsapp(client, owner, tramiteId, subject, body) {
  if (owner?.avisos_whatsapp && owner.telefono) {
    await client.query('INSERT INTO whatsapp_outbox(tramite_id,recipient,subject,body) VALUES($1,$2,$3,$4)', [tramiteId, owner.telefono, subject, body]);
  }
}
export async function updateTramite(id, transform, actor) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const found = await client.query('SELECT data FROM tramites WHERE id=$1 FOR UPDATE', [id]);
    if (!found.rowCount) { await client.query('ROLLBACK'); return null; }
    const next = transform(found.rows[0].data);
    if (!next) { await client.query('ROLLBACK'); return false; }
    await client.query('UPDATE tramites SET data=$2,updated_at=now() WHERE id=$1', [id,next]);
    await client.query('INSERT INTO audit_events(tramite_id,actor_id,event_type,payload) VALUES($1,$2,$3,$4)', [id,actor.id,'transition',next.historial.at(-1)]);
    const owner = await client.query('SELECT u.email,u.avisos_email,u.telefono,u.avisos_whatsapp FROM users u JOIN tramites t ON t.user_id=u.id WHERE t.id=$1', [id]);
    if (owner.rows[0]?.avisos_email) await client.query('INSERT INTO notification_outbox(recipient,subject,body) VALUES($1,$2,$3)', [owner.rows[0].email, `Actualización de rectificación ${id}`, `Tu solicitud ${id} cambió a ${next.estado}. Motivo: ${next.motivo}`]);
    await enqueueWhatsapp(client, owner.rows[0], id, `Actualización ${id}`, `Tu solicitud ${id} cambió a ${next.estado}. Motivo: ${next.motivo}`);
    await client.query('COMMIT'); return next;
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
export async function importTramites(rows, actor, filename = 'import.csv') {
  const client = await pool.connect(); let inserted = 0;
  try {
    await client.query('BEGIN');
    for (const data of rows) {
      const owner = await client.query('SELECT id FROM users WHERE codigo=$1', [data.codigo]);
      if (!owner.rowCount) continue;
      const normalized = { ...data, userId: owner.rows[0].id };
      const result = await client.query('INSERT INTO tramites(id,user_id,data) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING', [normalized.id, normalized.userId, normalized]);
      if (result.rowCount) {
        inserted += 1;
        await client.query('INSERT INTO audit_events(tramite_id,actor_id,event_type,payload) VALUES($1,$2,$3,$4)', [data.id,actor.id,'imported',{ filename }]);
      }
    }
    await client.query('INSERT INTO import_batches(actor_id,filename,row_count) VALUES($1,$2,$3)',[actor.id,filename,inserted]);
    await client.query('COMMIT'); return inserted;
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
export async function bulkTransition(items, estado, actor) {
  const allowed = { Aprobada:['En revisión'], Rechazada:['En revisión'] };
  if (!allowed[estado]) throw new Error('Decisión masiva no válida.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of items) {
      const found = await client.query('SELECT data FROM tramites WHERE id=$1 FOR UPDATE', [item.id]);
      if (!found.rowCount || !allowed[estado].includes(found.rows[0].data.estado) || !String(item.motivo || '').trim()) throw new Error(`No se pudo aplicar la decisión al trámite ${item.id}.`);
      const old = found.rows[0].data; const stamp = new Date().toLocaleString('es-PE');
      const next = { ...old, estado, alerta:'', motivo:item.motivo.trim(), paso:estado === 'Aprobada' ? 3 : 2, actualizado:`Ahora · ${actor.nombre}`, historial:[...(old.historial || []), { estado, usuario:`${actor.nombre} · ${actor.rol}`, fecha:stamp, motivo:item.motivo.trim() }] };
      await client.query('UPDATE tramites SET data=$2,updated_at=now() WHERE id=$1',[item.id,next]);
      await client.query('INSERT INTO audit_events(tramite_id,actor_id,event_type,payload) VALUES($1,$2,$3,$4)',[item.id,actor.id,'transition',next.historial.at(-1)]);
      const owner = await client.query('SELECT u.email,u.avisos_email,u.telefono,u.avisos_whatsapp FROM users u JOIN tramites t ON t.user_id=u.id WHERE t.id=$1',[item.id]);
      if (owner.rows[0]?.avisos_email) await client.query('INSERT INTO notification_outbox(recipient,subject,body) VALUES($1,$2,$3)',[owner.rows[0].email,`Actualización de rectificación ${item.id}`,`Tu solicitud cambió a ${estado}. Motivo: ${item.motivo.trim()}`]);
      await enqueueWhatsapp(client, owner.rows[0], item.id, `Actualización ${item.id}`, `Tu solicitud cambió a ${estado}. Motivo: ${item.motivo.trim()}`);
    }
    await client.query('COMMIT'); return items.length;
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
export async function importExecutions(ids, actor, filename) {
  const client = await pool.connect();
  let executed = 0; let observed = 0;
  try {
    await client.query('BEGIN');
    for (const row of ids) {
      const { id, resultado = 'EJECUTADA', observacion = '' } = row;
      const found = await client.query('SELECT data FROM tramites WHERE id=$1 FOR UPDATE',[id]);
      if (!found.rowCount || found.rows[0].data.estado !== 'Aprobada') throw new Error(`El trámite ${id} no existe o no está aprobado; no se aplicó el archivo.`);
      if (!['EJECUTADA','OBSERVADA'].includes(resultado)) throw new Error(`Resultado no reconocido para ${id}: ${resultado}.`);
      const old = found.rows[0].data; const stamp = new Date().toLocaleString('es-PE');
      const reason = resultado === 'EJECUTADA' ? `Ejecución confirmada por ${filename}` : (observacion || `MAT dejó una observación en ${filename}`);
      const next = resultado === 'EJECUTADA'
        ? { ...old, estado:'Ejecutada', alerta:'', paso:4, actualizado:`Ahora · ${actor.nombre}`, motivo:reason, historial:[...(old.historial || []),{estado:'Ejecutada',usuario:`${actor.nombre} · ${actor.rol}`,fecha:stamp,motivo:reason}] }
        : { ...old, alerta:reason, actualizado:`Ahora · Observación MAT`, historial:[...(old.historial || []),{estado:old.estado,usuario:`${actor.nombre} · MAT`,fecha:stamp,motivo:reason}] };
      await client.query('UPDATE tramites SET data=$2,updated_at=now() WHERE id=$1',[id,next]);
      await client.query('INSERT INTO audit_events(tramite_id,actor_id,event_type,payload) VALUES($1,$2,$3,$4)',[id,actor.id,resultado === 'EJECUTADA' ? 'execution_import' : 'execution_observed',{filename,estado:resultado,motivo:reason}]);
      const owner = await client.query('SELECT u.email,u.avisos_email,u.telefono,u.avisos_whatsapp FROM users u JOIN tramites t ON t.user_id=u.id WHERE t.id=$1',[id]);
      if (owner.rows[0]?.avisos_email) await client.query('INSERT INTO notification_outbox(recipient,subject,body) VALUES($1,$2,$3)',[owner.rows[0].email,resultado === 'EJECUTADA' ? `Rectificación ejecutada ${id}` : `Observación de MAT ${id}`,`${reason}. Archivo: ${filename}`]);
      await enqueueWhatsapp(client, owner.rows[0], id, resultado === 'EJECUTADA' ? `Rectificación ejecutada ${id}` : `Observación MAT ${id}`, `${reason}. Archivo: ${filename}`);
      if (resultado === 'EJECUTADA') executed += 1; else observed += 1;
    }
    await client.query('COMMIT'); return { executed, observed };
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
}
export async function recordMatSimulation({ id, actor, mode, response }) {
  await query('INSERT INTO mat_simulations(id,actor_id,mode,request_count,response) VALUES($1,$2,$3,$4,$5)',[id,actor.id,mode,response.length,JSON.stringify(response)]);
}
export async function getPublicSummary() {
  const r = await query(`SELECT data->>'estado' estado,count(*)::int cantidad FROM tramites GROUP BY data->>'estado'`);
  return Object.fromEntries(r.rows.map((row) => [row.estado,row.cantidad]));
}
