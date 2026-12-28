import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, Bell, LayoutDashboard, ListTodo, LogOut, Plus, Shield, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import { api } from "../api";
import { getSocket } from "../socket";

export default function Layout() {
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    api.get("/notifications").then(r => setUnread(r.data.notifications.filter(n => !n.is_read).length)).catch(() => {});
    const socket = getSocket();
    socket.emit("authenticate", user.id);
    socket.on("notification:new", () => setUnread(n => n + 1));
    return () => socket.off("notification:new");
  }, [user.id]);
  const links = [
    { to: "/", label: "Overview", icon: LayoutDashboard },
    { to: "/incidents", label: "Incidents", icon: ListTodo },
    { to: "/new", label: "Report incident", icon: Plus },
    { to: "/notifications", label: "Notifications", icon: Bell, count: unread },
  ];
  if (user.role !== "Engineer") links.push({ to: "/team", label: "Team", icon: Users });
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={21}/></div><span>pulse<span className="brand-light">ops</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{links.map(item => <NavLink key={item.to} to={item.to} end={item.to === "/"} className={({isActive}) => `nav-link ${isActive ? "active" : ""}`}><item.icon size={18}/><span>{item.label}</span>{item.count > 0 && <b className="nav-count">{item.count}</b>}</NavLink>)}</nav>
      <div className="sidebar-bottom">
        <div className="status-pill"><span className="pulse-dot"/> All systems operational</div>
        <div className="profile">
          <div className="avatar">{user.name.split(" ").map(x=>x[0]).slice(0,2).join("")}</div>
          <div className="profile-info"><strong>{user.name}</strong><small>{user.role}</small></div>
          <button className="icon-button" title="Sign out" onClick={() => { logout(); navigate("/login"); }}><LogOut size={17}/></button>
        </div>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><span className="crumb">Workspace</span><span className="crumb-sep">/</span><strong>Incident Command</strong></div><div className="topbar-right"><span className="live-label"><span className="pulse-dot"/> LIVE</span><span className="topbar-user">{user.team} team</span></div></header>
      <div className="page-content"><Outlet/></div>
    </main>
  </div>;
}
