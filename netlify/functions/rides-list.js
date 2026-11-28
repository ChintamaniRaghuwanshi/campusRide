import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';

export async function handler(event){
 const auth=await requireAuth(event);if(auth.response)return auth.response;
 const db=getDb();
 await db.from('rides').update({status:'in_progress',started_at:new Date().toISOString(),updated_at:new Date().toISOString()})
   .lte('departure_at',new Date().toISOString()).gt('filled_seats',0).eq('status','open');
 await db.from('rides').update({status:'expired',updated_at:new Date().toISOString()})
  .lte('departure_at',new Date(Date.now()-30*60*1000).toISOString()).in('status',['open','full','in_progress']);
 let query=db.from('rides').select('*, creator:users!rides_creator_id_fkey(id,full_name,avatar_url,academic_year,branch,gender,profile_completed)')
  .in('status',['open','full','in_progress']).order('departure_at',{ascending:true});
 const p=event.queryStringParameters||{};
 if(p.direction)query=query.eq('direction',p.direction);
 if(p.hub)query=query.eq('hub',p.hub);
 if(p.mode)query=query.eq('ride_mode',p.mode);
 if(p.hideFull==='true')query=query.neq('status','full');
 if(p.date==='today'||p.date==='tomorrow'){
  const base=new Date();base.setHours(0,0,0,0);if(p.date==='tomorrow')base.setDate(base.getDate()+1);
  const end=new Date(base);end.setDate(end.getDate()+1);
  query=query.gte('departure_at',base.toISOString()).lt('departure_at',end.toISOString());
 }
 const {data:rides,error:dbError}=await query;
 if(dbError)return error(500,'Could not load rides');
 const visible=(rides||[]).filter(r=>{
  if(r.gender_preference==='open')return true;
  if(!['Male','Female'].includes(auth.user.gender))return false;
  return r.creator.gender===auth.user.gender;
 });
 const safe=visible.map(r=>({ ...r, creator:{id:r.creator.id,full_name:r.creator.full_name,avatar_url:r.creator.avatar_url,academic_year:r.creator.academic_year,branch:r.creator.branch,profile_completed:r.creator.profile_completed} }));
 return json(200,{rides:safe});
}
