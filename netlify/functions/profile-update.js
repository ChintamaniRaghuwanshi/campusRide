import { z } from 'zod';
import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { error,json } from './_lib/response.js';

export async function handler(event) {
  if(event.httpMethod!=='POST') return error(405,'Method not allowed');
  const auth=await requireAuth(event); if(auth.response)return auth.response;
  let body; try{body=JSON.parse(event.body||'{}')}catch{return error(400,'Invalid request')}
  const parsed=z.object({
    fullName:z.string().trim().min(2).max(80),
    academicYear:z.enum(['1st','2nd','3rd','4th']),
    branch:z.enum(['CSE','ECE','EEE','Mech','Civil','ISE','AI/ML','Other']),
    gender:z.enum(['Male','Female','Other','Prefer not to say']),
    phone:z.string().regex(/^[6-9]\d{9}$/),
    avatarDataUrl:z.string().regex(/^data:image\/(jpeg|png|webp);base64,/).max(2800000).optional()
  }).safeParse(body);
  if(!parsed.success) return error(400,'Check the profile fields and 10-digit Indian phone number');
  const db=getDb();
  let avatarUrl=auth.user.avatar_url;
  if(parsed.data.avatarDataUrl){
    const mimeMatch=parsed.data.avatarDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,/);
    if(!mimeMatch)return error(400,'Unsupported profile photo type');
    const ext=mimeMatch[1].split('/')[1].replace('jpeg','jpg');
    const base64=parsed.data.avatarDataUrl.split(',')[1];
    const bytes=Buffer.from(base64,'base64');
    if(bytes.length>2*1024*1024)return error(400,'Profile photo must be at most 2 MB');
    const path=`${auth.user.id}/avatar.${ext}`;
    const {error:uploadError}=await db.storage.from('avatars').upload(path,bytes,{contentType:mimeMatch[1],upsert:true});
    if(uploadError)return error(500,'Could not upload profile photo');
    const {data}=db.storage.from('avatars').getPublicUrl(path);
    avatarUrl=data.publicUrl;
  }
  const {data,error:updateError}=await db.from('users').update({
    full_name:parsed.data.fullName,academic_year:parsed.data.academicYear,branch:parsed.data.branch,
    gender:parsed.data.gender,phone:parsed.data.phone,avatar_url:avatarUrl,profile_completed:true,updated_at:new Date().toISOString()
  }).eq('id',auth.user.id).select('*').single();
  if(updateError)return error(500,'Could not save profile');
  return json(200,{user:data});
}
