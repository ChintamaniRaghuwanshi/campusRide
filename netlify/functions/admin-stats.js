import { requireAdmin } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error, json } from './_lib/response.js';
import { logError } from './_lib/env.js';

const rideStatuses = ['open', 'full', 'in_progress', 'completed', 'expired', 'cancelled'];
const requestStatuses = ['pending', 'accepted', 'declined', 'cancelled'];

export async function handler(event) {
  if (event.httpMethod !== 'GET') return error(405, 'Method not allowed');
  const auth = await requireAdmin(event);
  if (auth.response) return auth.response;

  try {
    const db = getDb();
    const now = new Date();
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
    const tomorrowStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();

    const [users, newUsers, totalRides, totalRequests, rideCounts, requestCounts] = await Promise.all([
      db.from('users').select('id', { count: 'exact', head: true }),
      db.from('users').select('id', { count: 'exact', head: true }).gte('created_at', todayStart).lt('created_at', tomorrowStart),
      db.from('rides').select('id', { count: 'exact', head: true }),
      db.from('ride_requests').select('id', { count: 'exact', head: true }),
      Promise.all(rideStatuses.map(status =>
        db.from('rides').select('id', { count: 'exact', head: true }).eq('status', status)
      )),
      Promise.all(requestStatuses.map(status =>
        db.from('ride_requests').select('id', { count: 'exact', head: true }).eq('status', status)
      ))
    ]);

    const failedQuery = [users, newUsers, totalRides, totalRequests, ...rideCounts, ...requestCounts]
      .find(result => result.error);
    if (failedQuery) {
      logError('admin-stats: Supabase query failed', failedQuery.error);
      return error(500, 'Could not load admin statistics');
    }

    const countsByStatus = (results, statuses) => Object.fromEntries(
      statuses.map((status, index) => [status, results[index].count || 0])
    );

    return json(200, {
      totalUsers: users.count || 0,
      newUsersToday: newUsers.count || 0,
      totalRides: totalRides.count || 0,
      ridesByStatus: countsByStatus(rideCounts, rideStatuses),
      totalJoinRequests: totalRequests.count || 0,
      requestsByStatus: countsByStatus(requestCounts, requestStatuses)
    });
  } catch (caughtError) {
    logError('admin-stats: could not load statistics', caughtError);
    return error(500, 'Could not load admin statistics');
  }
}
