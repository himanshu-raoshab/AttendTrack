import { useEffect, useState } from "react";
import { api } from "../api";
export default function StudentAttendance(){
 const [rows,setRows]=useState([]);const [error,setError]=useState("");
 useEffect(()=>{api("/attendance/my-summary").then(d=>setRows(d.summary||[])).catch(e=>setError(e.message))},[]);
 return <><div className="section-heading"><div><span className="eyebrow">PERSONAL REPORT</span><h2>My attendance</h2><p className="muted">Subject-wise attendance calculated from recorded class sessions.</p></div></div>{error&&<div className="alert">{error}</div>}<div className="table-wrap"><table><thead><tr><th>Subject</th><th>Total classes</th><th>Present / late</th><th>Absent</th><th>Percentage</th><th>Alert</th></tr></thead><tbody>{rows.map(r=><tr key={r.courseId}><td><b>{r.subject}</b><small>{r.title} · {r.code}</small></td><td>{r.total}</td><td>{r.present}</td><td>{r.absent}</td><td><b>{r.percentage}%</b><div className="progress"><i style={{width:`${Math.min(100,r.percentage)}%`}}/></div></td><td><span className={`status ${r.percentage<75?"danger":"good"}`}>{r.percentage<75?"Shortage":"On track"}</span></td></tr>)}</tbody></table></div></>;
}
