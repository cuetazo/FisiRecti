import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { createUser, getRosterRegistration } from '../../../lib/db';
import { createSession, sessionCookie } from '../../../lib/auth';

export async function POST(req) {
  try {
    const b = await req.json();
    const nombre = String(b.nombre || '').trim();
    const email = String(b.email || '').trim().toLowerCase();
    const codigo = String(b.codigo || '').trim();
    const telefono = String(b.telefono || '').trim();
    const password = String(b.password || '');
    const bad = (error, status = 400) => NextResponse.json({ error }, { status });
    if (nombre.length < 3) return bad('Ingresa tu nombre completo.');
    if (!email.endsWith('@unmsm.edu.pe')) return bad('Usa tu correo institucional @unmsm.edu.pe.', 403);
    if (!/^\d{8}$/.test(codigo)) return bad('El código de estudiante debe tener 8 dígitos.');
    const roster = await getRosterRegistration(codigo);
    if (roster.enabled && !roster.student) return bad('El código no figura en el padrón de alumnos. Verifica el código con tu escuela.', 403);
    if (telefono.replace(/\D/g,'').length < 9) return bad('Ingresa un teléfono válido para avisos.');
    if (password.length < 10) return bad('La contraseña debe tener al menos 10 caracteres.');
    if (!b.consentimiento) return bad('Debes aceptar el tratamiento de datos para continuar.');
    const user = await createUser({ id: `u${randomUUID()}`, nombre: roster.student?.nombre || nombre, email, codigo, escuela: b.escuela || 'Ingeniería de Software', rol: 'alumno', telefono, consentimiento: true, avisosWhatsapp: Boolean(b.avisosWhatsapp) }, await bcrypt.hash(password, 12));
    const response = NextResponse.json({ user, tramites: [] }, { status: 201 });
    response.cookies.set(sessionCookie(createSession(user)));
    return response;
  } catch (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'El correo o código ya está registrado.' }, { status: 409 });
    console.error('register failed', error);
    return NextResponse.json({ error: 'No se pudo crear la cuenta.' }, { status: 500 });
  }
}
