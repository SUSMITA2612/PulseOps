import { useEffect, useState } from "react";
import { Users, UserRound, ShieldCheck } from "lucide-react";
import { api } from "../api";
export default function Team() {
  const [users,setUsers]=useState([]),[items,setItems]=useState([]);
  useEffect(()=>{Promise.all([api.get("/users"),api.get("/incidents")]).then(([u,i])=>{setUsers(u.data.users);setItems(i.data.incidents);});},[]);
  return <div className="page-stack"><div className="page-heading"><div><span className="eyebrow">WORKSPACE / PEOPLE</span><h1>Team directory</h1><p>People and active workload across your workspace.</p></div><div className="directory-count"><Users size={17}/>{users.length} members</div></div><div className="team-grid">{users.map(u=>{const active=items.filter(i=>i.assignee_id===u.id&&i.status!=="Resolved").length;return <div className="panel member-card" key={u.id}><div className="member-top"><div className="member-avatar">{u.name.split(" ").map(x=>x[0]).slice(0,2).join("")}</div><span className="member-online"><i/> Active</span></div><h3>{u.name}</h3><p>{u.email}</p><div className="member-role"><ShieldCheck size={14}/>{u.role}</div><div className="member-stats"><div><strong>{active}</strong><small>Active incidents</small></div><div><strong>{u.team}</strong><small>Team</small></div></div></div>;})}</div></div>;
}
