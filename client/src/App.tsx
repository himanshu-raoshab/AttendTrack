import { Routes, Route } from "react-router-dom";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminCourse from "@/pages/AdminCourse";
import TeacherDashboard from "@/pages/TeacherDashboard";
import MarkAttendance from "@/pages/MarkAttendance";
import AuditTrail from "@/pages/AuditTrail";
import ShortageReport from "@/pages/ShortageReport";
import StudentDashboard from "@/pages/StudentDashboard";
import NotFound from "@/pages/NotFound";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected pages: any signed-in user, then role-gated groups (RBAC) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/courses/:id" element={<AdminCourse />} />
          </Route>
          <Route element={<ProtectedRoute roles={["teacher"]} />}>
            <Route path="/teacher" element={<TeacherDashboard />} />
          </Route>
          <Route element={<ProtectedRoute roles={["teacher", "admin"]} />}>
            <Route path="/attendance/:courseId" element={<MarkAttendance />} />
            <Route path="/audit" element={<AuditTrail />} />
            <Route path="/shortage" element={<ShortageReport />} />
          </Route>
          <Route element={<ProtectedRoute roles={["student"]} />}>
            <Route path="/student" element={<StudentDashboard />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
