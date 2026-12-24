import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * Student ids are public (the leaderboard shows them), so an id alone must never
 * open an account. Logging in sets this signed, HttpOnly cookie and the API trusts
 * only the id inside it.
 */
const COOKIE_NAME = 'lk_session';
const MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

function sign(payload: string): string {
  // Server-only secret. Never fall back to the public key: anyone could sign with it.
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('SUPABASE_SERVICE_ROLE_KEY sozlanmagan');
  return createHmac('sha256', secret).update(`student-session:v1:${payload}`).digest('base64url');
}

export async function startStudentSession(studentId: string): Promise<void> {
  const payload = `${studentId}.${Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS}`;
  (await cookies()).set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endStudentSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** The logged-in student's id, or null when the cookie is missing, forged or expired. */
export async function getSessionStudentId(): Promise<string | null> {
  const parts = ((await cookies()).get(COOKIE_NAME)?.value || '').split('.');
  if (parts.length !== 3) return null;

  const [studentId, expires, signature] = parts;
  const expected = Buffer.from(sign(`${studentId}.${expires}`));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  return Number(expires) > Date.now() / 1000 ? studentId : null;
}
