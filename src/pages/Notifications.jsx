import { useCallback,useState } from 'react';
import toast from 'react-hot-toast';
import { Bell } from 'lucide-react';
import { api } from '../lib/api';
import { usePolling } from '../hooks/usePolling';
export default function Notifications(){
 const [items,setItems]=useState([]);const [loading,setLoading]=useState(true);
 const load=useCallback(async()=>{try{const d=await api('notifications-list');setItems(d.notifications)}catch(e){toast.error(e.message)}finally{setLoading(false)}},[]);
 usePolling(load);
 const read=async()=>{await api('notifications-read',{method:'POST',body:'{}'});load()};
 return <div className="notifications-page"><div className="page-heading"><div><span className="eyebrow">Stay in the loop</span><h1>Notifications</h1></div>{items.some(n=>!n.is_read)&&<button className="outline-btn" onClick={read}>Mark all read</button>}</div>{loading?<div className="page-loader"><span className="spinner"/></div>:items.length?<div className="notification-list">{items.map(n=><article className={!n.is_read?'unread':''} key={n.id}><span className="notification-icon"><Bell/></span><div><b>{n.title}</b><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString()}</small></div></article>)}</div>:<div className="empty-state"><span>🔔</span><h2>All caught up</h2><p>New ride updates will appear here.</p></div>}</div>;
}
