import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Layout() {
  const { user, logout } = useAuth(); const navigate = useNavigate();
  const leave = async () => { await logout(); navigate("/login"); };
  return <div className="app-shell">
    <aside className="sidebar"><Link className="brand" to="/dashboard">◎ AttendTrack</Link>
      <div className="profile"><div className="avatar">{user?.name?.[0]?.toUpperCase()}</div><div><b>{user?.name}</b><small>{user?.role}</small></div></div>
      <nav><NavLink to="/dashboard">Dashboard</NavLink>{user?.role !== "student" && <><NavLink to="/courses">Courses & classes</NavLink><NavLink to="/shortage">Shortage list</NavLink></>}{user?.role === "student" && <NavLink to="/my-attendance">My attendance</NavLink>}</nav>
      <button className="logout" onClick={leave}>Log out ↗</button>
    </aside>
    <main className="main"><header><div><span className="eyebrow">ATTENDANCE MANAGEMENT</span><h1>Welcome back, {user?.name?.split(" ")[0]}</h1></div><span className="role-chip">{user?.role}</span></header><Outlet /></main>
  </div>;
}
