import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { findUserByEmail, getTramites } from '../../../lib/db';
import { createSession, sessionCookie } from '../../../lib/auth';

export async function POST(req) {
  try {
    const { email = '', password = '' } = await req.json();
    const mail = String(email).trim().toLowerCase();
    if (!mail.endsWith('@unmsm.edu.pe')) return NextResponse.json({ error: 'Usa tu correo institucional @unmsm.edu.pe.' }, { status: 403 });
    const found = await findUserByEmail(mail);
    if (!found || !(await bcrypt.compare(String(password), found.passwordHash))) return NextResponse.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 });
    const { passwordHash, ...user } = found;
    const response = NextResponse.json({ user, tramites: await getTramites(user) });
    response.cookies.set(sessionCookie(createSession(user)));
    return response;
  } catch (error) {
    console.error('login failed', error);
    return NextResponse.json({ error: 'No se pudo iniciar sesión.' }, { status: 500 });
  }
}
