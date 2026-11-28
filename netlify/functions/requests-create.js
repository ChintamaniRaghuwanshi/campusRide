import { z } from 'zod';
import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 let body;try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
 const parsed=z.object({rideId:z.string().uuid(),note:z.string().trim().max(200).optional()}).safeParse(body);
 if(!parsed.success)return error(400,'Check the join request');
 const db=getDb();
 const {data:ride}=await db.from('rides').select('*').eq('id',parsed.data.rideId).maybeSingle();
 if(!ride)return error(404,'Ride not found');
 if(ride.creator_id===auth.user.id)return error(400,'You cannot request to join your own ride');
 if(!['open','full'].includes(ride.status)||ride.filled_seats>=ride.capacity)return error(400,'This ride is not available');
 if(new Date(ride.departure_at).getTime()<=Date.now())return error(400,'This ride has expired');
 if(ride.gender_preference==='same_gender'){
  const {data:creator}=await db.from('users').select('gender').eq('id',ride.creator_id).single();
  if(!['Male','Female'].includes(auth.user.gender)||creator?.gender!==auth.user.gender)return error(403,'This ride is only open to the same gender');
 }
 const {data:existing}=await db.from('ride_requests').select('id').eq('ride_id',ride.id).eq('requester_id',auth.user.id).maybeSingle();
 if(existing)return error(409,'You have already requested this ride');
 const {data:request,error:dbError}=await db.from('ride_requests').insert({ride_id:ride.id,requester_id:auth.user.id,note:parsed.data.note||null,status:'pending'}).select('*').single();
 if(dbError)return error(409,'Could not create the request');
 await db.from('notifications').insert({user_id:ride.creator_id,type:'join_request',title:'New ride request',body:`${auth.user.full_name||'A student'} wants to join your ride.`,ride_id:ride.id});
 return json(201,{request});
}
