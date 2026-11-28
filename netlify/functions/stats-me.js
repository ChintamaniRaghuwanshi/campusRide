import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';
export async function handler(event){
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 const db=getDb();
 const {data:created}=await db.from('rides').select('id,hub').eq('creator_id',auth.user.id).eq('status','completed');
 const {data:joined}=await db.from('ride_requests').select('ride:rides(id,hub,status)').eq('requester_id',auth.user.id).eq('status','accepted');
 const completedIds=new Set([...(created||[]).map(r=>r.id),...(joined||[]).filter(r=>r.ride?.status==='completed').map(r=>r.ride.id)]);
 const hubs={'Koramangala':220,'HSR Layout':240,'Indiranagar':260,'Electronic City':450,'BTM Layout':180,'Whitefield':430,'Jayanagar':200,'Marathahalli':360};
 let money=0;for(const id of completedIds){const ride=[...(created||[]),...(joined||[]).map(r=>r.ride)].find(r=>r?.id===id);if(ride)money+=(hubs[ride.hub]||250)/3}
 return json(200,{sharedRides:completedIds.size,moneySaved:Math.round(money),co2Reduced:Math.round(completedIds.size*2.5*10)/10,reliabilityCount:auth.user.reliability_count||0});
}
