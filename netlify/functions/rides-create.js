import { z } from 'zod';
import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';

export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 if(!auth.user.profile_completed)return error(403,'Complete your profile first');
 let body;try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
 const hubs=['Koramangala','HSR Layout','Indiranagar','Electronic City','BTM Layout','Whitefield','Jayanagar','Marathahalli'];
 const schema=z.object({
  direction:z.enum(['campus_to_hub','hub_to_campus']),hub:z.enum(hubs),
  landmark:z.string().trim().max(80).optional(),departureAt:z.string().datetime({offset:true}),
  flexible:z.boolean(),rideMode:z.enum(['auto_cab','offer_seat','walking']),
  capacity:z.number().int().min(1).max(6),genderPreference:z.enum(['open','same_gender'])
 });
 const parsed=schema.safeParse(body);if(!parsed.success)return error(400,'Check the ride details');
 if(new Date(parsed.data.departureAt).getTime()<=Date.now())return error(400,'Departure time cannot be in the past');
 const db=getDb();
 const {data,error:dbError}=await db.from('rides').insert({
  creator_id:auth.user.id,direction:parsed.data.direction,hub:parsed.data.hub,landmark:parsed.data.landmark||null,
  departure_at:parsed.data.departureAt,flexible:parsed.data.flexible,ride_mode:parsed.data.rideMode,
  capacity:parsed.data.capacity,gender_preference:parsed.data.genderPreference,status:'open'
 }).select('*').single();
 if(dbError)return error(500,'Could not publish the ride');
 return json(201,{ride:data});
}
