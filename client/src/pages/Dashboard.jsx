import { useEffect, useState } from "react";
import { Activity, AlertOctagon, ArrowUpRight, CheckCircle2, Clock3, Plus, ShieldAlert, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api";
import { getSocket } from "../socket";
import IncidentTable from "../components/IncidentTable";
import { useAuth } from "../context/AuthContext";

function Metric({ label, value, note, icon:Icon, tone }) { return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19}/></div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></div>; }
const COLORS = ["#f16b6b","#efa64b","#5e9cf6","#30b98b"];
export default function Dashboard() {
  const [data,setData]=useState(null), [incidents,setIncidents]=useState([]);
  const {user}=useAuth();
  const load=()=>Promise.all([api.get("/analytics"),api.get("/incidents")]).then(([a,i])=>{setData(a.data);setIncidents(i.data.incidents);});
  useEffect(()=>{load(); const s=getSocket(); ["incident:created","incident:updated","incident:escalated"].forEach(e=>s.on(e,load)); return ()=>["incident:created","incident:updated","incident:escalated"].forEach(e=>s.off(e,load));},[]);
  if(!data) return <div className="loading">Loading your command center...</div>;
  const m=data.metrics;
  return <div className="page-stack">
    <div className="page-heading"><div><span className="eyebrow">MONDAY, DECEMBER 28, 2026</span><h1>Good to see you, {user.name.split(" ")[0]} <span className="wave">✦</span></h1><p>Here's what's happening across your incident landscape.</p></div><Link to="/new" className="primary-button"><Plus size={17}/> Report incident</Link></div>
    <div className="metric-grid">
      <Metric label="Total incidents" value={m.total} note="All recorded incidents" icon={Activity} tone="purple"/>
      <Metric label="Open incidents" value={m.open} note="Require attention" icon={Clock3} tone="blue"/>
      <Metric label="Critical incidents" value={m.critical} note="Highest priority" icon={AlertOctagon} tone="red"/>
      <Metric label="Resolved" value={m.resolved} note={`${m.resolutionRate}% resolution rate`} icon={CheckCircle2} tone="green"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-heading"><div><h2>Incident distribution</h2><p>Breakdown by severity level</p></div><span className="panel-icon"><ShieldAlert size={17}/></span></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.bySeverity} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={4}>{data.bySeverity.map((e,i)=><Cell key={e.name} fill={COLORS[i]}/>)}</Pie><Tooltip contentStyle={{background:"#151d31",border:"1px solid #29344c",borderRadius:10,color:"#fff"}}/></PieChart></ResponsiveContainer><div className="chart-legend">{data.bySeverity.map((x,i)=><div key={x.name}><span style={{background:COLORS[i]}}/>{x.name}<b>{x.value}</b></div>)}</div></div></section>
      <section className="panel chart-panel"><div className="panel-heading"><div><h2>Team workload</h2><p>Currently assigned unresolved incidents</p></div><span className="panel-icon"><TrendingUp size={17}/></span></div><div className="bar-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.teamWorkload} margin={{top:10,right:8,left:-20,bottom:0}}><CartesianGrid stroke="#263148" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" tick={{fill:"#8d9ab2",fontSize:11}} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{fill:"#8d9ab2",fontSize:11}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#151d31",border:"1px solid #29344c",borderRadius:10,color:"#fff"}}/><Bar dataKey="count" name="Active incidents" fill="#7c72ed" radius={[6,6,0,0]} barSize={32}/></BarChart></ResponsiveContainer></div></section>
    </div>
    <section className="panel"><div className="panel-heading"><div><h2>Recent incidents</h2><p>Latest activity from your workspace</p></div><Link to="/incidents" className="text-link">View all <ArrowUpRight size={15}/></Link></div><IncidentTable incidents={incidents} compact/></section>
    <div className="bottom-insight"><div className="insight-icon"><Activity size={19}/></div><div><strong>Stay proactive</strong><p>Keep an eye on critical incidents and make sure every issue has a clear owner.</p></div><Link to="/incidents">Open incident queue <ArrowUpRight size={15}/></Link></div>
  </div>;
}
