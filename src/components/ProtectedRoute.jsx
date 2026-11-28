import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export default function ProtectedRoute({children,profileRequired=true}){
 const {user,loading}=useAuth();
 if(loading)return <div className="page-loader"><span className="spinner"/></div>;
 if(!user)return <Navigate to="/" replace />;
 if(profileRequired&&!user.profile_completed)return <Navigate to="/profile/setup" replace />;
 return children;
}
