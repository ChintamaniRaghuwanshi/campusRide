import { z } from 'zod';
import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 let body={};try{body=JSON.parse(event.body||'{}')}catch{}
 const ids=z.array(z.string().uuid()).optional().safeParse(body.ids);
 if(!ids.success)return error(400,'Invalid notification ids');
 const db=getDb();let query=db.from('notifications').update({is_read:true}).eq('user_id',auth.user.id);
 if(ids.data)query=query.in('id',ids.data);else query=query.eq('is_read',false);
 const {error:dbError}=await query;if(dbError)return error(500,'Could not update notifications');
 return json(200,{message:'Notifications updated'});
}
