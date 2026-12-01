import { requireAdmin } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error, json } from './_lib/response.js';
import { logError } from './_lib/env.js';

async function findUsers(db, column, search) {
  return db.from('users')
    .select('id, full_name, email, academic_year, branch, gender, created_at')
    .ilike(column, `%${search}%`)
    .order('created_at', { ascending: false });
}

export async function handler(event) {
  if (event.httpMethod !== 'GET') return error(405, 'Method not allowed');
  const auth = await requireAdmin(event);
  if (auth.response) return auth.response;

  const search = (event.queryStringParameters?.search || '').trim();
  try {
    const db = getDb();
    let rows;

    if (search) {
      const [byName, byEmail] = await Promise.all([
        findUsers(db, 'full_name', search),
        findUsers(db, 'email', search)
      ]);
      const failedQuery = [byName, byEmail].find(result => result.error);
      if (failedQuery) {
        logError('admin-users: Supabase search failed', failedQuery.error);
        return error(500, 'Could not load users');
      }
      rows = [...new Map([...byName.data, ...byEmail.data].map(user => [user.id, user])).values()];
      rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else {
      const result = await db.from('users')
        .select('id, full_name, email, academic_year, branch, gender, created_at')
        .order('created_at', { ascending: false });
      if (result.error) {
        logError('admin-users: Supabase query failed', result.error);
        return error(500, 'Could not load users');
      }
      rows = result.data;
    }

    // Keep the response limited to fields intended for the admin user table.
    return json(200, {
      users: rows.map(user => ({
        name: user.full_name,
        email: user.email,
        year: user.academic_year,
        branch: user.branch,
        gender: user.gender,
        joinedAt: user.created_at
      }))
    });
  } catch (caughtError) {
    logError('admin-users: could not load users', caughtError);
    return error(500, 'Could not load users');
  }
}
