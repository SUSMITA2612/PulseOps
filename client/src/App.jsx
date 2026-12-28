import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Incidents from "./pages/Incidents";
import NewIncident from "./pages/NewIncident";
import IncidentDetail from "./pages/IncidentDetail";
import Team from "./pages/Team";
import Notifications from "./pages/Notifications";

function Protected({ children }) { const { user, loading } = useAuth(); if (loading) return <div className="loading full-loading">Starting PulseOps...</div>; return user ? children : <Navigate to="/login" replace/>; }
export default function App() {
  return <Routes><Route path="/login" element={<Login/>}/><Route element={<Protected><Layout/></Protected>}><Route path="/" element={<Dashboard/>}/><Route path="/incidents" element={<Incidents/>}/><Route path="/new" element={<NewIncident/>}/><Route path="/incidents/:id" element={<IncidentDetail/>}/><Route path="/team" element={<Team/>}/><Route path="/notifications" element={<Notifications/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes>;
}
