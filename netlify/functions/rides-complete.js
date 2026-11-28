import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 let body;try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
 const db=getDb();const {data:ride}=await db.from('rides').select('*').eq('id',body.rideId).maybeSingle();
 if(!ride)return error(404,'Ride not found');if(ride.creator_id!==auth.user.id)return error(403,'Only the creator can complete this ride');
 await db.from('rides').update({status:'completed',completed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',ride.id);
 return json(200,{message:'Ride completed'});
}
