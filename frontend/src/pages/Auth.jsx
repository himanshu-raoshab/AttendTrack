import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Auth({ mode }) {
  const isRegister = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", password: "", studentId: "" });
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const { login, register } = useAuth(); const navigate = useNavigate();
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setError(""); setBusy(true);
    try { if (isRegister) await register(form); else await login(form.email, form.password); navigate("/dashboard"); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return <div className="auth-page"><div className="auth-art"><div className="art-content"><span className="logo-mark">◎</span><h1>Every class.<br/>Every presence.<br/><em>On track.</em></h1><p>One simple place to manage attendance, monitor progress and stay ahead.</p><div className="art-stat"><b>75%</b><span>Default attendance requirement</span></div></div></div>
    <form className="auth-card" onSubmit={submit}><span className="eyebrow">ATTENDTRACK PORTAL</span><h2>{isRegister ? "Create your account" : "Sign in to your account"}</h2><p className="muted">{isRegister ? "Student accounts can be created here." : "Enter your details to continue."}</p>
      {isRegister && <><label>Full name<input name="name" value={form.name} onChange={change} required minLength="2" placeholder="Your name"/></label><label>Student ID (optional)<input name="studentId" value={form.studentId} onChange={change} placeholder="e.g. STU1024"/></label></>}
      <label>Email address<input type="email" name="email" value={form.email} onChange={change} required placeholder="name@college.edu"/></label>
      <label>Password<input type="password" name="password" value={form.password} onChange={change} required minLength="8" placeholder="At least 8 characters"/></label>
      {error && <div className="alert">{error}</div>}<button className="primary full" disabled={busy}>{busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"} <span>→</span></button>
      <p className="switch-auth">{isRegister ? "Already registered?" : "New student?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
    </form></div>;
}
