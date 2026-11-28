import { z } from 'zod';
import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 let body;try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
 const parsed=z.object({requestId:z.string().uuid(),action:z.enum(['accept','decline'])}).safeParse(body);
 if(!parsed.success)return error(400,'Invalid response');
 const db=getDb();
 const {data:req}=await db.from('ride_requests').select('*,ride:rides!ride_requests_ride_id_fkey(*)').eq('id',parsed.data.requestId).single();
 if(!req)return error(404,'Request not found');if(req.ride.creator_id!==auth.user.id)return error(403,'Only the creator can respond');
 if(parsed.data.action==='accept'){
  const {data}=await db.rpc('accept_ride_request',{p_request_id:req.id,p_creator_id:auth.user.id});
  if(!data?.[0]?.accepted)return error(409,'The ride is full or the request is no longer pending');
 }else{
  await db.from('ride_requests').update({status:'declined',updated_at:new Date().toISOString()}).eq('id',req.id);
  await db.from('notifications').insert({user_id:req.requester_id,type:'request_declined',title:'Request declined',body:'The ride creator could not add you.',ride_id:req.ride_id});
 }
 return json(200,{message:parsed.data.action==='accept'?'Request accepted':'Request declined'});
}
