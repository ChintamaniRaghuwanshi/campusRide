import { useRef,useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Camera, BadgeCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
export default function Setup(){
 const {user,setUser}=useAuth();const navigate=useNavigate();const [preview,setPreview]=useState(user?.avatar_url||'');const [loading,setLoading]=useState(false);const [form,setForm]=useState({fullName:'',academicYear:'1st',branch:'CSE',gender:'Male',phone:''});const fileRef=useRef();
 const photo=e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>2*1024*1024)return toast.error('Photo must be at most 2 MB');if(!['image/jpeg','image/png','image/webp'].includes(file.type))return toast.error('Use JPG, PNG or WebP');const reader=new FileReader();reader.onload=()=>setPreview(reader.result);reader.readAsDataURL(file)};
 const submit=async e=>{e.preventDefault();setLoading(true);try{const d=await api('profile-update',{method:'POST',body:JSON.stringify({...form,avatarDataUrl:preview.startsWith('data:image')?preview:undefined})});setUser(d.user);toast.success('Profile ready!');navigate('/feed')}catch(e){toast.error(e.message)}finally{setLoading(false)}};
 return <main className="setup-page"><section className="setup-card"><span className="eyebrow">One-time profile</span><h1>Let's get you<br/><em>campus ready.</em></h1><form onSubmit={submit}>
  <button type="button" className="avatar-upload" onClick={()=>fileRef.current.click()}>{preview?<img src={preview} alt="Profile preview"/>:<Camera/>}<span>{preview?'Change photo':'Add photo'}</span></button><input ref={fileRef} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={photo}/>
  <label>Full name<input value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} required minLength="2"/></label>
  <div className="form-grid"><label>Academic year<select value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}>{['1st','2nd','3rd','4th'].map(v=><option key={v}>{v}</option>)}</select></label><label>Branch<select value={form.branch} onChange={e=>setForm({...form,branch:e.target.value})}>{['CSE','ECE','EEE','Mech','Civil','ISE','AI/ML','Other'].map(v=><option key={v}>{v}</option>)}</select></label></div>
  <label>Gender<select value={form.gender} onChange={e=>setForm({...form,gender:e.target.value})}>{['Male','Female','Other','Prefer not to say'].map(v=><option key={v}>{v}</option>)}</select></label>
  <label>WhatsApp number<div className="phone-input"><span>+91</span><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value.replace(/\D/g,'').slice(0,10)})} inputMode="numeric" pattern="[6-9][0-9]{9}" required/></div></label>
  <button className="primary-btn" disabled={loading}><BadgeCheck/> {loading?'Saving...':'Complete profile'}</button>
 </form></section></main>;
}
