import { useEffect,useState } from "react";
import { api } from "../api";
export default function Shortage(){
 const [threshold,setThreshold]=useState(75);const [rows,setRows]=useState([]);const [error,setError]=useState("");
 const load=()=>api(`/attendance/shortage?threshold=${threshold}`).then(d=>setRows(d.shortage||[])).catch(e=>setError(e.message));
 useEffect(()=>{load()},[threshold]);
 return <><div className="section-heading"><div><span className="eyebrow">EARLY WARNING</span><h2>Attendance shortage</h2><p className="muted">Students whose subject attendance is below the selected requirement.</p></div><label className="threshold">Required %<input type="number" min="0" max="100" value={threshold} onChange={e=>setThreshold(e.target.value)}/></label></div>{error&&<div className="alert">{error}</div>}<div className="table-wrap"><table><thead><tr><th>Student</th><th>Subject</th><th>Classes attended</th><th>Attendance</th><th>Gap</th></tr></thead><tbody>{rows.map((r,i)=><tr key={`${r.studentId}-${r.courseId}-${i}`}><td><b>{r.studentName}</b><small>{r.email}</small></td><td>{r.subject}<small>{r.course}</small></td><td>{r.present} / {r.total}</td><td><span className="status danger">{r.percentage}%</span></td><td>{Math.max(0,Number(threshold)-r.percentage).toFixed(1)}%</td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No shortage records found for this threshold.</div>}</div></>;
}
