import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE = 'fisi_session';
function secret() {
  const key = process.env.SESSION_SECRET;
  if (!key || key.length < 32) throw new Error('SESSION_SECRET debe tener al menos 32 caracteres.');
  return key;
}
function sign(value) { return createHmac('sha256', secret()).update(value).digest('base64url'); }
export function createSession(user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, exp: Date.now() + 1000 * 60 * 60 * 12 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
export function sessionCookie(token) {
  return { name: COOKIE, value: token, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 12 };
}
export async function getSessionId() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload)); const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try { const parsed = JSON.parse(Buffer.from(payload,'base64url').toString()); return parsed.exp > Date.now() ? parsed.id : null; } catch { return null; }
}
export function clearSessionCookie() { return { name: COOKIE, value: '', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 0 }; }
export function hasRole(user, roles) { return Boolean(user && roles.includes(user.rol)); }
