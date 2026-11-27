import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import StudentAttendance from "./pages/StudentAttendance";
import Shortage from "./pages/Shortage";
export default function App(){
 const {user}=useAuth();
 return <Routes>
  <Route path="/" element={<Navigate to={user?"/dashboard":"/login"} replace/>}/>
  <Route path="/login" element={user?<Navigate to="/dashboard"/>:<Auth mode="login"/>}/>
  <Route path="/register" element={user?<Navigate to="/dashboard"/>:<Auth mode="register"/>}/>
  <Route element={<ProtectedRoute/>}><Route element={<Layout/>}>
   <Route path="/dashboard" element={<Dashboard/>}/>
   <Route element={<ProtectedRoute roles={["admin","teacher"]}/>}>
    <Route path="/courses" element={<Courses/>}/><Route path="/courses/:id" element={<CourseDetail/>}/><Route path="/shortage" element={<Shortage/>}/>
   </Route>
   <Route element={<ProtectedRoute roles={["student"]}/>}><Route path="/my-attendance" element={<StudentAttendance/>}/></Route>
  </Route></Route>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>;
}
