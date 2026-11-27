import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
export default function Dashboard() {
  const { user } = useAuth(); const [courses, setCourses] = useState([]); const [summary, setSummary] = useState([]); const [error, setError] = useState("");
  useEffect(() => { (async () => { try {
    const c = await api("/courses"); setCourses(c.courses || []);
    if (user.role === "student") { const s = await api("/attendance/my-summary"); setSummary(s.summary || []); }
  } catch(e) { setError(e.message); } })(); }, [user.role]);
  const avg = summary.length ? (summary.reduce((a,b) => a+b.percentage,0)/summary.length).toFixed(1) : "—";
  return <><section className="welcome-card"><div><span className="eyebrow light">YOUR OVERVIEW</span><h2>{user.role === "student" ? "Your learning, in attendance." : "A clear view of every class."}</h2><p>{user.role === "student" ? "Keep your attendance healthy and stay ready for every assessment." : "Manage classes, record attendance and spot shortages early."}</p></div><div className="welcome-icon">◷</div></section>
    {error && <div className="alert">{error}</div>}
    <div className="stats-grid"><div className="stat-card"><span>Enrolled / managed courses</span><strong>{courses.length}</strong><small>Active course records</small></div>{user.role === "student" ? <div className="stat-card"><span>Average attendance</span><strong>{avg}{avg !== "—" ? "%" : ""}</strong><small>Across recorded subjects</small></div> : <div className="stat-card"><span>Access level</span><strong className="capitalize">{user.role}</strong><small>Role-based workspace</small></div>}<div className="stat-card"><span>Attendance target</span><strong>75%</strong><small>Default shortage threshold</small></div></div>
    <div className="section-heading"><div><span className="eyebrow">WORKSPACE</span><h2>{user.role === "student" ? "Your subjects" : "Your courses"}</h2></div>{user.role !== "student" && <Link className="text-link" to="/courses">Manage courses →</Link>}</div>
    {courses.length ? <div className="course-grid">{courses.map(c => <article className="course-card" key={c._id}><div className="course-top"><span className="course-icon">▤</span><span className="course-code">{c.code}</span></div><h3>{c.title}</h3><p>{c.subject} · {c.className}</p><div className="course-bottom"><span>{c.students?.length || 0} students</span><span>{c.teacher?.name || "Teacher"}</span></div>{user.role !== "student" && <Link to={`/courses/${c._id}`} className="text-link">Open class →</Link>}</article>)}</div> : <div className="empty">No courses found yet. Ask your teacher or administrator to add you to a course.</div>}
    {user.role === "student" && <><div className="section-heading"><div><span className="eyebrow">PROGRESS</span><h2>Subject attendance</h2></div><Link className="text-link" to="/my-attendance">View details →</Link></div><div className="table-wrap"><table><thead><tr><th>Subject</th><th>Classes</th><th>Present</th><th>Attendance</th><th>Status</th></tr></thead><tbody>{summary.map(s=><tr key={s.courseId}><td><b>{s.subject}</b><small>{s.code}</small></td><td>{s.total}</td><td>{s.present}</td><td><b>{s.percentage}%</b><div className="progress"><i style={{width:`${Math.min(100,s.percentage)}%`}}/></div></td><td><span className={s.percentage < 75 ? "status danger" : "status good"}>{s.percentage < 75 ? "Shortage" : "On track"}</span></td></tr>)}</tbody></table></div></>}
  </>;
}
