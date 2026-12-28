import { AlertCircle, ArrowUpRight, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
export function Severity({ value }) { return <span className={`severity severity-${(value||"low").toLowerCase()}`}><i/>{value}</span>; }
export function Status({ value }) { return <span className={`status status-${(value||"open").toLowerCase().replace(" ","-")}`}>{value}</span>; }
export default function IncidentTable({ incidents, compact=false }) {
  if (!incidents.length) return <div className="empty-state"><AlertCircle size={25}/><strong>No incidents found</strong><span>Try changing your filters or report a new incident.</span></div>;
  return <div className="table-wrap"><table><thead><tr><th>INCIDENT</th><th>SEVERITY</th><th>STATUS</th><th>ASSIGNEE</th><th>UPDATED</th><th/></tr></thead><tbody>{incidents.slice(0, compact ? 5 : 100).map(i=><tr key={i.id}><td><Link className="incident-link" to={`/incidents/${i.id}`}><span className="incident-id">INC-{String(i.id).padStart(4,"0")}</span><strong>{i.title}</strong></Link><small className="table-sub">{i.service} · {i.category}</small></td><td><Severity value={i.severity}/></td><td><Status value={i.status}/></td><td><span className="assignee"><span className="mini-avatar">{i.assignee_name ? i.assignee_name[0] : "—"}</span>{i.assignee_name || "Unassigned"}</span></td><td><span className="muted"><Clock3 size={13}/> {new Date(i.updated_at || i.created_at).toLocaleDateString()}</span></td><td><Link to={`/incidents/${i.id}`} className="row-arrow"><ArrowUpRight size={16}/></Link></td></tr>)}</tbody></table></div>;
}
