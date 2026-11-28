import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 const id=event.queryStringParameters?.id;
 if(!id)return error(400,'Ride id is required');
 const db=getDb();
 const {data:ride,error:dbError}=await db.from('rides').select('*,creator:users!rides_creator_id_fkey(id,full_name,avatar_url,academic_year,branch,gender,profile_completed,phone)').eq('id',id).single();
 if(dbError||!ride)return error(404,'Ride not found');
 const {data:members}=await db.from('ride_requests').select('requester:users!ride_requests_requester_id_fkey(id,full_name,avatar_url,academic_year,branch,phone)').eq('ride_id',id).eq('status','accepted');
 const isCreator=ride.creator_id===auth.user.id;
 const isMember=(members||[]).some(m=>m.requester.id===auth.user.id);
 const creator=isCreator||isMember?ride.creator:{id:ride.creator.id,full_name:ride.creator.full_name,avatar_url:ride.creator.avatar_url,academic_year:ride.creator.academic_year,branch:ride.creator.branch,profile_completed:ride.creator.profile_completed};
 const safeMembers=isCreator||isMember?(members||[]).map(m=>m.requester):[];
 return json(200,{ride:{...ride,creator},members:safeMembers});
}
