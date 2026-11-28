import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 let body;try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
 if(!body.rideId)return error(400,'Ride id is required');
 const db=getDb();const {data:ride}=await db.from('rides').select('*').eq('id',body.rideId).maybeSingle();
 if(!ride)return error(404,'Ride not found');if(ride.creator_id!==auth.user.id)return error(403,'Only the creator can cancel this ride');
 await db.from('rides').update({status:'cancelled',cancelled_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',ride.id);
 const {data:requests}=await db.from('ride_requests').select('requester_id').eq('ride_id',ride.id).in('status',['pending','accepted']);
 if(requests?.length)await db.from('notifications').insert(requests.map(r=>({user_id:r.requester_id,type:'ride_cancelled',title:'Ride cancelled',body:'The creator cancelled the ride.',ride_id:ride.id})));
 await db.from('ride_requests').update({status:'cancelled',updated_at:new Date().toISOString()}).eq('ride_id',ride.id).in('status',['pending','accepted']);
 return json(200,{message:'Ride cancelled'});
}
