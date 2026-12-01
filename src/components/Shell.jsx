import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, Bike, CircleUserRound, House, Plus, LogOut, Moon, Sun, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Shell(){
 const {logout,user}=useAuth();const navigate=useNavigate();
 const [dark,setDark]=useState(()=>localStorage.getItem('campus-theme')==='dark');
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('campus-theme',dark?'dark':'light')},[dark]);
 const signOut=async()=>{await logout();navigate('/')};
 return <div className="app-shell">
  <header className="topbar"><NavLink className="brand" to="/feed"><span className="brand-mark"><Bike size={21}/></span><span>Campus<span>Ride</span></span></NavLink>
   <nav className="desktop-nav">
    <NavLink to="/feed"><House/> Feed</NavLink><NavLink to="/my-rides">My Rides</NavLink><NavLink to="/notifications"><Bell/> Alerts</NavLink><NavLink to="/profile"><CircleUserRound/> Profile</NavLink>{user?.isAdmin&&<NavLink to="/admin"><ShieldCheck/> Admin</NavLink>}
   </nav>
   <div className="nav-actions"><button className="icon-btn" onClick={()=>setDark(v=>!v)} aria-label="Toggle dark mode">{dark?<Sun/>:<Moon/>}</button><button className="icon-btn" onClick={signOut} aria-label="Log out"><LogOut/></button></div>
  </header>
  <main className="main-content"><Outlet/></main>
  <button className="mobile-post" onClick={()=>navigate('/feed?post=1')} aria-label="Post a ride"><Plus/></button>
  <nav className={user?.isAdmin?'bottom-nav admin-bottom-nav':'bottom-nav'}><NavLink to="/feed"><House/><span>Feed</span></NavLink><NavLink to="/my-rides"><Bike/><span>My Rides</span></NavLink><button onClick={()=>navigate('/feed?post=1')} className="bottom-post"><Plus/></button><NavLink to="/notifications"><Bell/><span>Alerts</span></NavLink><NavLink to="/profile"><CircleUserRound/><span>Profile</span></NavLink>{user?.isAdmin&&<NavLink to="/admin"><ShieldCheck/><span>Admin</span></NavLink>}</nav>
 </div>;
}
