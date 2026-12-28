import "dotenv/config";
import express from "express";
import http from "node:http";
import cors from "cors";
import { Server } from "socket.io";
import db from "./database.js";
import authRoutes from "./routes/auth.js";
import incidentRoutes from "./routes/incidents.js";
import miscRoutes from "./routes/misc.js";
import { authenticate } from "./middleware/auth.js";

const app = express();
const server = http.createServer(app);
const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
const io = new Server(server, { cors: { origin: clientUrl, methods: ["GET","POST","PATCH"] } });
app.set("io", io);
app.use(cors({ origin: clientUrl }));
app.use(express.json({ limit: "1mb" }));

io.on("connection", socket => {
  socket.on("authenticate", userId => {
    if (Number.isInteger(Number(userId))) socket.join(`user:${Number(userId)}`);
  });
});

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "PulseOps API" }));
app.use("/api/auth", authRoutes);
app.use("/api", authenticate, miscRoutes);
app.use("/api/incidents", authenticate, incidentRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server." });
});

// Simple periodic escalation worker. Critical/High/Medium/Low response targets
// are set when incidents are created; overdue open incidents are escalated once.
setInterval(() => {
  const overdue = db.prepare(`SELECT * FROM incidents
    WHERE status!='Resolved' AND response_deadline IS NOT NULL
    AND response_deadline < ? AND id NOT IN (SELECT incident_id FROM escalations)`).all(new Date().toISOString());
  for (const incident of overdue) {
    const lead = db.prepare("SELECT id FROM users WHERE role='Team Lead' LIMIT 1").get();
    db.prepare("INSERT INTO escalations (incident_id,escalated_to,reason) VALUES (?,?,?)")
      .run(incident.id, lead?.id || null, "Response deadline exceeded");
    db.prepare("INSERT INTO activities (incident_id,user_id,action,details) VALUES (?,?,?,?)")
      .run(incident.id, null, "Incident escalated", "Response deadline exceeded; team lead notified.");
    if (lead) {
      const result = db.prepare("INSERT INTO notifications (user_id,incident_id,message) VALUES (?,?,?)")
        .run(lead.id, incident.id, `Incident #${incident.id} has exceeded its response deadline.`);
      io.to(`user:${lead.id}`).emit("notification:new", { id: result.lastInsertRowid, incident_id: incident.id, message: `Incident #${incident.id} has exceeded its response deadline.`, is_read: 0, created_at: new Date().toISOString() });
    }
    io.emit("incident:escalated", { incident_id: incident.id });
  }
}, 15000);

const port = Number(process.env.PORT || 5000);
server.listen(port, () => console.log(`PulseOps API running at http://localhost:${port}`));
