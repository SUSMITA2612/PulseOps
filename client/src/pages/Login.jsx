import { useState } from "react";
import { Activity, ArrowRight, LockKeyhole } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
export default function Login() {
  const { login } = useAuth(); const navigate = useNavigate();
  const [email,setEmail]=useState("admin@pulseops.dev"), [password,setPassword]=useState("Admin@123"), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  const submit = async e => { e.preventDefault(); setError(""); setBusy(true); try { await login(email,password); navigate("/"); } catch(err) { setError(err.response?.data?.message || "Unable to sign in."); } finally { setBusy(false); } };
  return <div className="login-page"><div className="login-decoration"><div className="orb orb-one"/><div className="orb orb-two"/><div className="login-grid"/></div><div className="login-card"><div className="brand login-brand"><div className="brand-mark"><Activity size={21}/></div><span>pulse<span className="brand-light">ops</span></span></div><div className="login-heading"><span className="eyebrow">INCIDENT COMMAND CENTER</span><h1>Stay ahead of<br/>every incident.</h1><p>Sign in to monitor, manage, and resolve incidents across your organization.</p></div><form onSubmit={submit} className="form-stack"><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>{error&&<div className="error-box">{error}</div>}<button className="primary-button full-button" disabled={busy}>{busy?"Signing in...":"Sign in to PulseOps"} <ArrowRight size={17}/></button></form><div className="demo-note"><LockKeyhole size={15}/><span>Demo login: admin@pulseops.dev / Admin@123</span></div><div className="login-footer">© 2026 PulseOps · Built for resilient teams</div></div></div>;
}
