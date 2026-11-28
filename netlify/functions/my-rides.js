import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 const db=getDb();
 await db.from('rides').update({status:'in_progress',started_at:new Date().toISOString(),updated_at:new Date().toISOString()})
   .lte('departure_at',new Date().toISOString()).gt('filled_seats',0).eq('status','open');
 await db.from('rides').update({status:'expired',updated_at:new Date().toISOString()}).lte('departure_at',new Date(Date.now()-30*60*1000).toISOString()).in('status',['open','full','in_progress']);
 const {data:posted}=await db.from('rides').select('*,requests:ride_requests(*,requester:users!ride_requests_requester_id_fkey(*))').eq('creator_id',auth.user.id).order('departure_at',{ascending:false});
 const {data:joined}=await db.from('ride_requests').select('*,ride:rides(*,creator:users!rides_creator_id_fkey(*))').eq('requester_id',auth.user.id).order('created_at',{ascending:false});
 if(!posted||!joined)return error(500,'Could not load your rides');
 // Public-safe copy: only creator and accepted members can receive phone numbers.
 for(const ride of posted||[]){
  for(const req of ride.requests||[]){
   if(req.requester)req.requester={...req.requester,phone:req.status==='accepted'||ride.creator_id===auth.user.id?req.requester.phone:null};
  }
 }
 return json(200,{posted:posted||[],joined:joined||[]});
}
