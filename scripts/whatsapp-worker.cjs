const { Pool } = require('pg');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const sendEnabled = process.env.WHATSAPP_SEND_ENABLED === 'true';
let connected = false;
let busy = false;

async function ensureOutbox() {
  await pool.query(`CREATE TABLE IF NOT EXISTS whatsapp_outbox (
    id bigserial PRIMARY KEY, tramite_id text, recipient text NOT NULL, subject text NOT NULL, body text NOT NULL,
    status text NOT NULL DEFAULT 'pending', attempts integer NOT NULL DEFAULT 0,
    available_at timestamptz NOT NULL DEFAULT now(), last_error text, created_at timestamptz NOT NULL DEFAULT now()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS whatsapp_outbox_pending_idx ON whatsapp_outbox(status,available_at,id)');
}

function normalizePhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 9 && digits.startsWith('9')) digits = `${process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '51'}${digits}`;
  return digits;
}

async function deliver() {
  if (!sendEnabled || !connected || busy) return;
  busy = true;
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const pending = await db.query(`SELECT * FROM whatsapp_outbox WHERE status='pending' AND available_at <= now()
      ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 5`);
    for (const item of pending.rows) {
      try {
        const phone = normalizePhone(item.recipient);
        if (phone.length < 10) throw new Error('El teléfono no está en formato internacional válido.');
        const numberId = await client.getNumberId(phone);
        if (!numberId) throw new Error('El teléfono no tiene una cuenta de WhatsApp disponible.');
        await client.sendMessage(numberId._serialized, `${item.subject}\n\n${item.body}`);
        await db.query("UPDATE whatsapp_outbox SET status='sent',attempts=attempts+1,last_error=NULL WHERE id=$1", [item.id]);
        console.log(`WhatsApp enviado para trámite ${item.tramite_id || item.id}.`);
      } catch (error) {
        const attempts = item.attempts + 1;
        const status = attempts >= 8 ? 'failed' : 'pending';
        await db.query(`UPDATE whatsapp_outbox SET status=$2,attempts=$3,
          available_at=now()+($4 * interval '1 minute'),last_error=$5 WHERE id=$1`,
        [item.id, status, attempts, Math.min(60, 2 ** attempts), String(error.message).slice(0, 500)]);
      }
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    if (error.code !== '42P01') console.error('WhatsApp outbox:', error.message);
  } finally { db.release(); busy = false; }
}

const client = new Client({
  authStrategy: new LocalAuth({ clientId: 'fisi-local', dataPath: process.env.WHATSAPP_AUTH_PATH || '/data/auth' }),
  puppeteer: {
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/chromium-browser',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  },
});

client.on('qr', (qr) => {
  console.log('Vincula el WhatsApp local: abre WhatsApp > Dispositivos vinculados > Vincular dispositivo y escanea este QR.');
  qrcode.generate(qr, { small: true });
});
client.on('authenticated', () => console.log('Sesión WhatsApp autenticada; las credenciales quedan en el volumen local.'));
client.on('ready', () => {
  connected = true;
  console.log(sendEnabled ? 'WhatsApp listo; envío de notificaciones habilitado.' : 'WhatsApp listo en modo seguro; el envío está pausado (WHATSAPP_SEND_ENABLED=false).');
});
client.on('auth_failure', (message) => { connected = false; console.error('Falló la autenticación de WhatsApp:', message); });
client.on('disconnected', (reason) => { connected = false; console.error('WhatsApp desconectado:', reason); });

async function shutdown() {
  connected = false;
  clearInterval(timer);
  await client.destroy().catch(() => {});
  await pool.end();
  process.exit(0);
}

let timer;
(async () => {
  await ensureOutbox();
  if (!sendEnabled) console.log('WhatsApp en modo seguro: conecta el cliente, pero no se enviarán mensajes hasta activar WHATSAPP_SEND_ENABLED=true.');
  timer = setInterval(() => deliver().catch((error) => console.error('WhatsApp worker:', error.message)), 5000);
  await client.initialize();
})().catch((error) => { console.error('No se pudo iniciar el cliente WhatsApp:', error); process.exit(1); });
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
