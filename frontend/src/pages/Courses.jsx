import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
export default function Courses() {
  const { user } = useAuth(); const [courses,setCourses]=useState([]); const [form,setForm]=useState({title:"",code:"",subject:"",className:""}); const [error,setError]=useState(""); const [message,setMessage]=useState("");
  const load=()=>api("/courses").then(d=>setCourses(d.courses||[])).catch(e=>setError(e.message));
  useEffect(()=>{load()},[]);
  const submit=async e=>{e.preventDefault();setError("");setMessage("");try{await api("/courses",{method:"POST",body:JSON.stringify(form)});setForm({title:"",code:"",subject:"",className:""});setMessage("Course created successfully.");load()}catch(e){setError(e.message)}};
  return <><div className="section-heading"><div><span className="eyebrow">ACADEMIC SETUP</span><h2>Courses & classes</h2><p className="muted">Create course records and manage student enrolment.</p></div></div>
    {user.role !== "student" && <form className="panel form-grid" onSubmit={submit}><h3 className="span-all">Create a course</h3><label>Course title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Database Management"/></label><label>Course code<input required value={form.code} onChange={e=>setForm({...form,code:e.target.value})} placeholder="DBMS301"/></label><label>Subject<input required value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} placeholder="Database Systems"/></label><label>Class / section<input required value={form.className} onChange={e=>setForm({...form,className:e.target.value})} placeholder="BCA - Sem 5"/></label><div className="span-all"><button className="primary">Create course →</button></div>{error&&<div className="alert span-all">{error}</div>}{message&&<div className="success span-all">{message}</div>}</form>}
    <div className="course-grid">{courses.map(c=><article className="course-card" key={c._id}><div className="course-top"><span className="course-icon">▤</span><span className="course-code">{c.code}</span></div><h3>{c.title}</h3><p>{c.subject} · {c.className}</p><div className="course-bottom"><span>{c.students?.length||0} enrolled</span><span>{c.teacher?.name||"Teacher"}</span></div><Link className="text-link" to={`/courses/${c._id}`}>Manage class →</Link></article>)}</div>
  </>;
}
