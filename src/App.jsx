import { Navigate, Route, Routes } from 'react-router-dom';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Setup from './pages/Setup';
import Feed from './pages/Feed';
import MyRides from './pages/MyRides';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Shell from './components/Shell';
import ProtectedRoute from './components/ProtectedRoute';

export default function App(){
 return <Routes>
  <Route path="/" element={<Landing/>}/>
  <Route path="/auth" element={<Auth/>}/>
  <Route path="/profile/setup" element={<ProtectedRoute profileRequired={false}><Setup/></ProtectedRoute>}/>
  <Route element={<ProtectedRoute><Shell/></ProtectedRoute>}>
   <Route path="/feed" element={<Feed/>}/>
   <Route path="/my-rides" element={<MyRides/>}/>
   <Route path="/notifications" element={<Notifications/>}/>
   <Route path="/profile" element={<Profile/>}/>
   <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard/></ProtectedRoute>}/>
  </Route>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>;
}
