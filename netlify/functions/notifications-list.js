import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 const db=getDb();
 const {data, error:dbError}=await db.from('notifications').select('*').eq('user_id',auth.user.id).order('created_at',{ascending:false}).limit(100);
 if(dbError)return error(500,'Could not load notifications');
 return json(200,{notifications:data||[],unread:(data||[]).filter(n=>!n.is_read).length});
}
