import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { getSocket } from "../socket";
import IncidentTable from "../components/IncidentTable";
export default function Incidents() {
  const [items,setItems]=useState([]),[search,setSearch]=useState(""),[status,setStatus]=useState("All"),[severity,setSeverity]=useState("All");
  const load=()=>api.get("/incidents").then(r=>setItems(r.data.incidents));
  useEffect(()=>{load();const s=getSocket();["incident:created","incident:updated","incident:escalated"].forEach(e=>s.on(e,load));return()=>["incident:created","incident:updated","incident:escalated"].forEach(e=>s.off(e,load));},[]);
  const filtered=useMemo(()=>items.filter(i=>(status==="All"||i.status===status)&&(severity==="All"||i.severity===severity)&&`${i.title} ${i.description} ${i.id}`.toLowerCase().includes(search.toLowerCase())),[items,status,severity,search]);
  return <div className="page-stack"><div className="page-heading"><div><span className="eyebrow">OPERATIONS / QUEUE</span><h1>Incident queue</h1><p>Track, prioritize, and manage every reported issue.</p></div><Link to="/new" className="primary-button"><Plus size={17}/> New incident</Link></div><div className="filter-bar"><div className="search-box"><Search size={17}/><input placeholder="Search incidents..." value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="filter-select"><SlidersHorizontal size={15}/><select value={status} onChange={e=>setStatus(e.target.value)}><option>All</option><option>Open</option><option>In Progress</option><option>Resolved</option></select></div><div className="filter-select"><select value={severity} onChange={e=>setSeverity(e.target.value)}><option>All</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></div><span className="result-count">{filtered.length} incidents</span></div><section className="panel"><IncidentTable incidents={filtered}/></section></div>;
}
