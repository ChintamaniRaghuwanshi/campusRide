import { z } from 'zod';
import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 if(event.httpMethod!=='POST')return error(405,'Method not allowed');
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 let body;try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
 const parsed=z.object({rideId:z.string().uuid(),votedUserId:z.string().uuid()}).safeParse(body);if(!parsed.success)return error(400,'Invalid vote');
 if(parsed.data.votedUserId===auth.user.id)return error(400,'You cannot vote for yourself');
 const db=getDb();
 const {data:ride}=await db.from('rides').select('*').eq('id',parsed.data.rideId).eq('status','completed').maybeSingle();
 if(!ride)return error(400,'Reliability votes are allowed only after completion');
 const {data:member}=await db.from('ride_requests').select('id').eq('ride_id',ride.id).eq('requester_id',auth.user.id).eq('status','accepted').maybeSingle();
 if(ride.creator_id!==auth.user.id&&!member)return error(403,'Only ride members can vote');
 const {data:targetMember}=await db.from('ride_requests').select('id').eq('ride_id',ride.id).eq('requester_id',parsed.data.votedUserId).eq('status','accepted').maybeSingle();
 if(ride.creator_id!==parsed.data.votedUserId&&!targetMember)return error(400,'You can only vote for another member');
 const {error:insertError}=await db.from('reliability_votes').insert({ride_id:ride.id,voter_id:auth.user.id,voted_user_id:parsed.data.votedUserId});
 if(insertError)return error(409,'You have already voted for this rider');
 const {count}=await db.from('reliability_votes').select('*',{count:'exact',head:true}).eq('voted_user_id',parsed.data.votedUserId);
 await db.from('users').update({reliability_count:count||0}).eq('id',parsed.data.votedUserId);
 return json(200,{message:'Reliable rider vote added'});
}
