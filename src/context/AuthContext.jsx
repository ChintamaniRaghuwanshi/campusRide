import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{api('auth-me').then(d=>setUser(d.user)).catch(()=>setUser(null)).finally(()=>setLoading(false));},[]);
 const logout=async()=>{await api('auth-logout',{method:'POST'});setUser(null)};
 return <AuthContext.Provider value={{user,setUser,loading,logout}}>{children}</AuthContext.Provider>;
}
export function useAuth(){return useContext(AuthContext)}
