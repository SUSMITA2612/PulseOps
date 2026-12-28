import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api";
export default function Notifications() {
  const [items,setItems]=useState([]);
  const load=()=>api.get("/notifications").then(r=>setItems(r.data.notifications));
  useEffect(()=>{load();},[]);
  const mark=async id=>{await api.patch(`/notifications/${id}/read`);load();};
  return <div className="page-stack"><div className="page-heading"><div><span className="eyebrow">WORKSPACE / ACTIVITY</span><h1>Notifications</h1><p>Stay up to date with incident activity and escalations.</p></div></div><section className="panel notification-list">{items.length===0?<div className="empty-state"><Bell size={25}/><strong>You're all caught up</strong><span>New incident notifications will appear here.</span></div>:items.map(n=><div className={`notification-row ${n.is_read?"read":""}`} key={n.id}><div className="notification-icon"><Bell size={17}/></div><div className="notification-content"><strong>{n.message}</strong><small>{new Date(n.created_at).toLocaleString()}</small>{n.incident_id&&<Link to={`/incidents/${n.incident_id}`}>View incident</Link>}</div>{!n.is_read&&<button className="text-button" onClick={()=>mark(n.id)}><CheckCheck size={15}/> Mark read</button>}</div>)}</section></div>;
}
