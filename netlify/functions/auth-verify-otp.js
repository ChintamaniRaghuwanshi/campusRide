import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from './_lib/db.js';
import { isAdminUser, signUser, authCookie } from './_lib/auth.js';
import { error, json } from './_lib/response.js';

export async function handler(event) {
  if (event.httpMethod !== 'POST') return error(405,'Method not allowed');
  let body; try { body=JSON.parse(event.body||'{}'); } catch { return error(400,'Invalid request'); }
  const parsed=z.object({ email:z.string().email(), otp:z.string().regex(/^\d{6}$/) }).safeParse(body);
  if (!parsed.success) return error(400,'Enter the complete 6-digit code');
  const email=parsed.data.email.trim().toLowerCase();
  const db=getDb();
  const { data:codes }=await db.from('otp_codes').select('*').eq('email',email).eq('used',false).eq('locked',false).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(1);
  const code=codes?.[0];
  if (!code) return error(400,'The code is invalid or expired');
  if (code.attempts>=5) {
    await db.from('otp_codes').update({locked:true}).eq('id',code.id);
    return error(423,'This code is locked. Request a new one.');
  }
  if (!(await bcrypt.compare(parsed.data.otp,code.code_hash))) {
    await db.from('otp_codes').update({attempts:code.attempts+1}).eq('id',code.id);
    return error(400,`Incorrect code. ${4-code.attempts} attempt(s) remaining.`);
  }
  await db.from('otp_codes').update({used:true}).eq('id',code.id);
  let { data:user }=await db.from('users').select('*').eq('email',email).maybeSingle();
  if (!user) {
    const { data:created,error:insertError}=await db.from('users').insert({email}).select('*').single();
    if(insertError) return error(500,'Could not create your account');
    user=created;
  }
  const token=signUser(user.id);
  return json(200,{ user, profileCompleted:user.profile_completed, isAdmin:isAdminUser(user) },{'set-cookie':authCookie(token)});
}
