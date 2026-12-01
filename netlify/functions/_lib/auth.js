import jwt from 'jsonwebtoken';
import { getDb } from './db.js';
import { error } from './response.js';
import { logError, validateRequiredEnv } from './env.js';

validateRequiredEnv();

export function getCookie(event, name) {
  const header = event.headers?.cookie || event.headers?.Cookie || '';
  const match = header.split(';').map(v => v.trim()).find(v => v.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export function signUser(userId) {
  try {
    return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: '7d', issuer: 'campus-ride' });
  } catch (caughtError) {
    logError('signUser: could not sign JWT', caughtError);
    throw caughtError;
  }
}

export function authCookie(token, clear = false) {
  if (clear) return 'campus_ride_token=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
  return `campus_ride_token=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`;
}

export async function requireAuth(event) {
  const token = getCookie(event, 'campus_ride_token');
  if (!token) return { response: error(401, 'Please sign in to continue') };
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'campus-ride' });
    const { data: user, error: dbError } = await getDb().from('users').select('*').eq('id', payload.sub).maybeSingle();
    if (dbError) logError('requireAuth: Supabase user lookup failed', dbError);
    if (dbError || !user) return { response: error(401, 'Session is invalid') };
    return { user };
  } catch (caughtError) {
    logError('requireAuth: JWT verification or session lookup failed', caughtError);
    return { response: error(401, 'Session is invalid') };
  }
}

export function isAdminUser(user) {
  // Compare normalized emails so spaces and capitalization in configuration don't matter.
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(user?.email?.trim().toLowerCase());
}

export async function requireAdmin(event) {
  const auth = await requireAuth(event);
  if (auth.response) return auth;
  if (!isAdminUser(auth.user)) return { response: error(403, 'Admin access required') };
  return auth;
}
