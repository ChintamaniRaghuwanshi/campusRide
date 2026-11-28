import { useCallback,useEffect,useState } from 'react';
import { BadgeCheck, IndianRupee, Leaf, ShieldCheck, ThumbsUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
export default function Profile(){
 const {user}=useAuth();const [stats,setStats]=useState(null);
 const load=useCallback(async()=>{try{setStats(await api('stats-me'))}catch(e){toast.error(e.message)}},[]);
 useEffect(()=>{load()},[load]);
 return <div className="profile-page"><section className="profile-hero"><div className="profile-avatar">{user.avatar_url?<img src={user.avatar_url} alt=""/>:<span>{user.full_name?.[0]||'?'}</span>}</div><div><span className="verified-label"><BadgeCheck/> Verified student</span><h1>{user.full_name}</h1><p>{user.academic_year} Year · {user.branch}</p></div></section><div className="impact-grid"><Stat icon={<IndianRupee/>} value={`₹${stats?.moneySaved||0}`} label="Money saved" color="pink"/><Stat icon={<Leaf/>} value={`${stats?.co2Reduced||0} kg`} label="CO₂ reduced" color="aqua"/><Stat icon={<ShieldCheck/>} value={stats?.sharedRides||0} label="Shared rides" color="violet"/><Stat icon={<ThumbsUp/>} value={stats?.reliabilityCount||0} label="Reliable votes" color="yellow"/></div></div>;
}
function Stat({icon,value,label,color}){return <article className={`stat-card ${color}`}><div>{icon}</div><strong>{value}</strong><span>{label}</span></article>}
