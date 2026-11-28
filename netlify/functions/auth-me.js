import { requireAuth } from './_lib/auth.js';
import { json } from './_lib/response.js';

export async function handler(event) {
  if (event.httpMethod !== 'GET') return json(405,{error:'Method not allowed'});
  const auth=await requireAuth(event);
  if(auth.response) return auth.response;
  return json(200,{ user:auth.user, profileCompleted:auth.user.profile_completed });
}
