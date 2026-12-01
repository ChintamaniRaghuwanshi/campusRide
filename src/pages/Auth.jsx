import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeCheck, ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function Auth(){
 const [step,setStep]=useState('email');const [email,setEmail]=useState('');const [otp,setOtp]=useState(['','','','','','']);const [countdown,setCountdown]=useState(0);const [loading,setLoading]=useState(false);const inputs=useRef([]);const navigate=useNavigate();const {setUser}=useAuth();
 useEffect(()=>{if(!countdown)return;const t=setTimeout(()=>setCountdown(v=>v-1),1000);return()=>clearTimeout(t)},[countdown]);
 const requestOtp=async()=>{setLoading(true);try{const d=await api('auth-request-otp',{method:'POST',body:JSON.stringify({email})});toast.success(d.message);setCountdown(30);setStep('otp')}catch(e){toast.error(e.message)}finally{setLoading(false)}};
 const verify=async(code)=>{setLoading(true);try{const d=await api('auth-verify-otp',{method:'POST',body:JSON.stringify({email,otp:code})});setUser({...d.user,isAdmin:d.isAdmin});toast.success('Verified!');navigate(d.profileCompleted?'/feed':'/profile/setup')}catch(e){toast.error(e.message)}finally{setLoading(false)}};
 const onDigit=(i,value)=>{const digit=value.replace(/\D/g,'').slice(-1);const next=[...otp];next[i]=digit;setOtp(next);if(digit&&i<5)inputs.current[i+1]?.focus();if(next.every(Boolean))verify(next.join(''))};
 const onKey=(i,e)=>{if(e.key==='Backspace'&&!otp[i]&&i>0)inputs.current[i-1]?.focus()};
 const paste=e=>{const digits=e.clipboardData.getData('text').replace(/\D/g,'').slice(0,6).split('');if(digits.length){const next=['','','','','',''];digits.forEach((d,i)=>next[i]=d);setOtp(next);inputs.current[Math.min(digits.length,5)]?.focus();if(digits.length===6)verify(digits.join(''))}};
 return <main className="auth-page"><button className="auth-back" onClick={()=>step==='otp'?setStep('email'):navigate('/')}><ArrowLeft/> Back</button><section className="auth-card">
  <div className="auth-logo"><BadgeCheck/></div><span className="eyebrow">Campus verification</span>
  {step==='email'?<><h1>What's your<br/><em>college email?</em></h1><p>We'll send a secure 6-digit code.</p><form onSubmit={e=>{e.preventDefault();requestOtp()}}><label htmlFor="email">College email</label><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@college.edu.in" required/><button className="primary-btn" disabled={loading}>{loading?'Sending...':'Send verification code'}</button></form></>:
  <><h1>Enter the<br/><em>6-digit code</em></h1><p>Sent to <b>{email}</b></p><div className="otp-row" onPaste={paste}>{otp.map((d,i)=><input key={i} ref={el=>inputs.current[i]=el} aria-label={`Digit ${i+1}`} inputMode="numeric" maxLength="1" value={d} onChange={e=>onDigit(i,e.target.value)} onKeyDown={e=>onKey(i,e)}/>)}</div><button className="resend-btn" disabled={countdown>0||loading} onClick={requestOtp}>{countdown>0?`Resend in 0:${String(countdown).padStart(2,'0')}`:'Resend code'}</button></>}
 </section></main>;
}
