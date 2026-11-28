import { getDb } from './_lib/db.js';
export async function handler(){
 const db=getDb();
 await db.from('rides').update({status:'in_progress',started_at:new Date().toISOString(),updated_at:new Date().toISOString()})
   .lte('departure_at',new Date().toISOString()).gt('filled_seats',0).eq('status','open');
 const cutoff=new Date(Date.now()-30*60*1000).toISOString();
 const {data:rides,error}=await db.from('rides').update({status:'expired',updated_at:new Date().toISOString()}).lte('departure_at',cutoff).in('status',['open','full','in_progress']).select('id');
 if(error) return {statusCode:500,body:JSON.stringify({error:'Could not expire rides'})};
 return {statusCode:200,body:JSON.stringify({expired:rides?.length||0})};
}
export const schedule='*/15 * * * *';
