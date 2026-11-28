import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { getDb } from './_lib/db.js';
import { error, json } from './_lib/response.js';
import { validateCollegeEmail } from './_lib/validation.js';
import { logError, validateRequiredEnv } from './_lib/env.js';

validateRequiredEnv();

export async function handler(event) {
  if (event.httpMethod !== 'POST') return error(405, 'Method not allowed');
  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (caughtError) {
    logError('auth-request-otp: could not parse request JSON', caughtError);
    return error(400, 'Invalid request');
  }
  const parsed = z.object({ email: z.string().email().transform(v => v.trim().toLowerCase()) }).safeParse(body);
  if (!parsed.success) return error(400, 'Enter a valid email address');
  const email = parsed.data.email;
  const emailError = validateCollegeEmail(email);
  if (emailError) return error(400, emailError);

  let db;
  try {
    db = getDb();
  } catch (caughtError) {
    logError('auth-request-otp: could not initialize Supabase', caughtError);
    return error(500, 'Could not process the request');
  }
  const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  let recent;
  let recentError;
  try {
    const result = await db.from('otp_codes').select('id,created_at').eq('email',email).gte('created_at',cutoff).order('created_at',{ascending:false});
    recent = result.data;
    recentError = result.error;
  } catch (caughtError) {
    logError('auth-request-otp: Supabase recent OTP lookup threw an exception', caughtError);
    return error(500, 'Could not process the request');
  }
  if (recentError) {
    logError('auth-request-otp: Supabase recent OTP lookup failed', recentError);
    return error(500, 'Could not process the request');
  }
  if ((recent || []).length >= 3) return error(429, 'Too many OTP requests. Try again after 10 minutes.');
  if (recent?.[0] && Date.now() - new Date(recent[0].created_at).getTime() < 30 * 1000) {
    return error(429, 'Please wait 30 seconds before requesting another OTP.');
  }

  let lockError;
  try {
    const result = await db.from('otp_codes').update({ locked:true }).eq('email',email).eq('used',false);
    lockError = result.error;
  } catch (caughtError) {
    logError('auth-request-otp: Supabase OTP lock update threw an exception', caughtError);
    return error(500, 'Could not process the request');
  }
  if (lockError) {
    logError('auth-request-otp: Supabase OTP lock update failed', lockError);
    return error(500, 'Could not process the request');
  }

  let otp;
  let codeHash;
  try {
    otp = String(crypto.randomInt(100000, 1000000));
    codeHash = await bcrypt.hash(otp, 10);
  } catch (caughtError) {
    logError('auth-request-otp: OTP generation or hashing failed', caughtError);
    return error(500, 'Could not create the verification code');
  }

  let insertError;
  try {
    const result = await db.from('otp_codes').insert({
      email, code_hash: codeHash, expires_at: new Date(Date.now()+10*60*1000).toISOString()
    });
    insertError = result.error;
  } catch (caughtError) {
    logError('auth-request-otp: Supabase OTP insert threw an exception', caughtError);
    return error(500, 'Could not create the verification code');
  }
  if (insertError) {
    logError('auth-request-otp: Supabase OTP insert failed', insertError);
    return error(500, 'Could not create the verification code');
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port:Number(process.env.SMTP_PORT || 587), secure:Number(process.env.SMTP_PORT)===465,
        auth:{ user:process.env.SMTP_USER, pass:process.env.SMTP_PASS }
      });
      await transporter.sendMail({
        from:process.env.EMAIL_FROM || process.env.SMTP_USER,
        to:email,
        subject:'Your Campus Ride verification code',
        html:`<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;background:#f8fafc;border-radius:16px"><h2>Verify your college email</h2><p>Your one-time code is:</p><div style="font-size:34px;font-weight:800;letter-spacing:10px;color:#7C3AED">${otp}</div><p>This code expires in 10 minutes.</p></div>`
      });
    } catch (caughtError) {
      logError('auth-request-otp: SMTP send failed', caughtError);
      return error(502, 'We could not send the verification email');
    }
  } else if (process.env.NODE_ENV !== 'production') {
    console.log(`[Campus Ride] Development OTP for ${email}: ${otp}`);
  } else {
    return error(503, 'Email service is not configured');
  }
  return json(200,{ message:'Verification code sent', resendSeconds:30 });
}
