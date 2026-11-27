import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
export default function CourseDetail() {
  const { id }=useParams(); const [course,setCourse]=useState(null); const [students,setStudents]=useState([]); const [date,setDate]=useState(new Date().toISOString().slice(0,10)); const [statuses,setStatuses]=useState({}); const [records,setRecords]=useState([]); const [studentId,setStudentId]=useState(""); const [error,setError]=useState(""); const [message,setMessage]=useState("");
  useEffect(()=>{api(`/courses/${id}`).then(d=>{setCourse(d.course);setStudents(d.course.students||[])}).catch(e=>setError(e.message))},[id]);
  const loadAttendance=async()=>{try{const d=await api(`/attendance/course/${id}?date=${date}`);setRecords(d.records||[]);const map={};(d.records||[]).forEach(r=>map[r.student._id]=r.status);setStatuses(map)}catch(e){setError(e.message)}};
  useEffect(()=>{if(course)loadAttendance()},[course,date]);
  const mark=async()=>{setError("");setMessage("");try{const data=students.map(s=>({studentId:s._id,status:statuses[s._id]||"absent"}));await api("/attendance/bulk",{method:"POST",body:JSON.stringify({courseId:id,date,records:data})});setMessage("Attendance saved.");loadAttendance()}catch(e){setError(e.message)}};
  const enrol=async e=>{e.preventDefault();try{await api(`/courses/${id}/enrol`,{method:"POST",body:JSON.stringify({studentId})});setStudentId("");const d=await api(`/courses/${id}`);setStudents(d.course.students||[]);setMessage("Student enrolled.")}catch(e){setError(e.message)}};
  if(!course)return <div className="panel">{error||"Loading course..."}</div>;
  return <><div className="section-heading"><div><span className="eyebrow">{course.code} · {course.className}</span><h2>{course.title}</h2><p className="muted">{course.subject} · Teacher: {course.teacher?.name}</p></div></div>
    <div className="panel"><div className="section-heading compact"><div><h3>Student enrolment</h3><p className="muted">{students.length} students enrolled</p></div></div><form className="inline-form" onSubmit={enrol}><select required value={studentId} onChange={e=>setStudentId(e.target.value)}><option value="">Select student account</option>{/* student accounts are selected by ID; paste below if needed */}</select><input value={studentId} onChange={e=>setStudentId(e.target.value)} placeholder="Paste student MongoDB ID" required/><button className="secondary">Enrol student</button></form><div className="student-chips">{students.map(s=><span key={s._id}>{s.name}</span>)}</div></div>
    <div className="panel"><div className="section-heading compact"><div><h3>Daily attendance</h3><p className="muted">Set each student's status, then save in bulk.</p></div><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
      {students.length===0?<div className="empty">Enrol students before marking attendance.</div>:<><div className="attendance-list">{students.map(s=><div className="attendance-row" key={s._id}><div><b>{s.name}</b><small>{s.studentId||s.email}</small></div><select value={statuses[s._id]||"absent"} onChange={e=>setStatuses({...statuses,[s._id]:e.target.value})}><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option></select></div>)}</div><button className="primary" onClick={mark}>Save attendance →</button></>}
      {error&&<div className="alert">{error}</div>}{message&&<div className="success">{message}</div>}
    </div>
    <div className="panel"><h3>Existing records for {date}</h3>{records.map(r=><div className="attendance-row" key={r._id}><b>{r.student?.name}</b><span className={`status ${r.status==="absent"?"danger":"good"}`}>{r.status}</span><small>{r.auditTrail?.length||0} edits logged</small></div>)}</div>
  </>;
}
