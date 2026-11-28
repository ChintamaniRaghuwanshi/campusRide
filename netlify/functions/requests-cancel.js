import { z } from 'zod';
import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 let body;try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
 const parsed=z.object({requestId:z.string().uuid()}).safeParse(body);if(!parsed.success)return error(400,'Request id is required');
 const db=getDb();
 const {data}=await db.rpc('cancel_ride_request',{p_request_id:parsed.data.requestId,p_user_id:auth.user.id});
 if(!data?.[0]?.cancelled)return error(403,'This request cannot be cancelled');
 return json(200,{message:'Request cancelled'});
}
