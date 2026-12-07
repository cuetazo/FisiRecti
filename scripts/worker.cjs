const { Pool } = require('pg');
const nodemailer = require('nodemailer');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const configured = Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
const transport = configured ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT || 587) === 465,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
}) : null;

async function deliver() {
  if (!configured) return;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const selected = await client.query(`SELECT * FROM notification_outbox WHERE status='pending' AND available_at <= now() ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 10`);
    for (const item of selected.rows) {
      try {
        await transport.sendMail({ from: process.env.SMTP_FROM, to: item.recipient, subject: item.subject, text: item.body });
        await client.query("UPDATE notification_outbox SET status='sent',attempts=attempts+1 WHERE id=$1", [item.id]);
      } catch (error) {
        const attempts = item.attempts + 1;
        const status = attempts >= 8 ? 'failed' : 'pending';
        await client.query('UPDATE notification_outbox SET status=$2,attempts=$3,available_at=now()+($4 * interval \'1 minute\'),last_error=$5 WHERE id=$1', [item.id,status,attempts,Math.min(60, 2 ** attempts),String(error.message).slice(0,500)]);
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code !== '42P01') console.error('notification worker:', error.message);
  } finally { client.release(); }
}

async function reviewRisk() {
  const maxHours = Math.max(1, Number(process.env.RISK_MAX_HOURS || 48));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const candidates = await client.query(`SELECT t.id,t.data,u.email,u.avisos_email,u.telefono,u.avisos_whatsapp FROM tramites t
      JOIN users u ON u.id=t.user_id WHERE t.data->>'estado'='Aprobada'
      AND t.updated_at < now()-($1::int * interval '1 hour') AND coalesce(t.data->>'alerta','')=''
      LIMIT 100 FOR UPDATE OF t SKIP LOCKED`, [maxHours]);
    for (const item of candidates.rows) {
      const reason = `Solicitud aprobada sin ejecución por más de ${maxHours} horas.`;
      const next = { ...item.data, alerta: reason };
      await client.query('UPDATE tramites SET data=$2 WHERE id=$1',[item.id,next]);
      await client.query('INSERT INTO audit_events(tramite_id,event_type,payload) VALUES($1,$2,$3)',[item.id,'risk_flagged',{reason,thresholdHours:maxHours}]);
      const subject = `Seguimiento requerido ${item.id}`;
      if (item.avisos_email) await client.query('INSERT INTO notification_outbox(recipient,subject,body) VALUES($1,$2,$3)',[item.email,subject,reason]);
      if (item.avisos_whatsapp && item.telefono) await client.query('INSERT INTO whatsapp_outbox(tramite_id,recipient,subject,body) VALUES($1,$2,$3,$4)',[item.id,item.telefono,subject,reason]);
    }
    await client.query('COMMIT');
    if (candidates.rowCount) console.log(`Revisión de riesgo: ${candidates.rowCount} solicitud(es) priorizada(s).`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code !== '42P01') console.error('risk review:',error.message);
  } finally { client.release(); }
}

console.log(configured ? 'Email worker activo.' : 'Email worker en espera: configura SMTP_HOST y SMTP_FROM.');
setInterval(() => deliver().catch((error) => console.error('worker iteration:', error.message)), 5000);
setInterval(() => reviewRisk().catch((error) => console.error('risk review iteration:',error.message)), 60 * 60 * 1000);
deliver();
reviewRisk();
process.on('SIGTERM', async () => { clearInterval(); await pool.end(); process.exit(0); });
