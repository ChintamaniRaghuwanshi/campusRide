import { authCookie } from './_lib/auth.js';
import { json } from './_lib/response.js';
export async function handler(event) {
  if(event.httpMethod!=='POST') return json(405,{error:'Method not allowed'});
  return json(200,{message:'Logged out'},{'set-cookie':authCookie(null,true)});
}
