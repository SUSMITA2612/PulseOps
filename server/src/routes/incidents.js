import { Router } from "express";
import db from "../database.js";
import { allowRoles } from "../middleware/auth.js";

const router = Router();
const deadlines = { Critical: 5, High: 15, Medium: 60, Low: 240 };
const canSeeAll = (role) => role === "Admin" || role === "Team Lead";

function activity(incidentId, userId, action, details) {
  db.prepare("INSERT INTO activities (incident_id,user_id,action,details) VALUES (?,?,?,?)")
    .run(incidentId, userId, action, details || "");
}
function notify(userId, incidentId, message, io) {
  if (!userId) return;
  const result = db.prepare("INSERT INTO notifications (user_id,incident_id,message) VALUES (?,?,?)").run(userId, incidentId, message);
  io.to(`user:${userId}`).emit("notification:new", { id: result.lastInsertRowid, incident_id: incidentId, message, is_read: 0, created_at: new Date().toISOString() });
}
function incidentQuery(id) {
  return db.prepare(`
    SELECT i.*, r.name AS reporter_name, a.name AS assignee_name
    FROM incidents i
    LEFT JOIN users r ON r.id=i.reporter_id
    LEFT JOIN users a ON a.id=i.assignee_id
    WHERE i.id=?
  `).get(id);
}

router.get("/", (req, res) => {
  const { status, severity, search } = req.query;
  let sql = `SELECT i.*, r.name reporter_name, a.name assignee_name
    FROM incidents i LEFT JOIN users r ON r.id=i.reporter_id LEFT JOIN users a ON a.id=i.assignee_id`;
  const clauses = [], params = [];
  if (!canSeeAll(req.user.role)) { clauses.push("(i.reporter_id=? OR i.assignee_id=?)"); params.push(req.user.id, req.user.id); }
  if (status) { clauses.push("i.status=?"); params.push(status); }
  if (severity) { clauses.push("i.severity=?"); params.push(severity); }
  if (search) { clauses.push("(i.title LIKE ? OR i.description LIKE ? OR CAST(i.id AS TEXT)=?)"); params.push(`%${search}%`, `%${search}%`, search); }
  if (clauses.length) sql += " WHERE " + clauses.join(" AND ");
  sql += " ORDER BY CASE i.severity WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END, i.created_at DESC";
  res.json({ incidents: db.prepare(sql).all(...params) });
});

router.post("/", (req, res) => {
  const { title, description, severity = "Medium", category = "Other", service = "General" } = req.body || {};
  if (!title?.trim() || !description?.trim()) return res.status(400).json({ message: "Title and description are required." });
  if (!["Critical","High","Medium","Low"].includes(severity)) return res.status(400).json({ message: "Invalid severity." });
  const deadline = new Date(Date.now() + deadlines[severity] * 60000).toISOString();
  const result = db.prepare(`INSERT INTO incidents (title,description,severity,category,service,reporter_id,response_deadline)
    VALUES (?,?,?,?,?,?,?)`).run(title.trim(), description.trim(), severity, category, service, req.user.id, deadline);
  activity(result.lastInsertRowid, req.user.id, "Incident created", `Created with ${severity} severity.`);
  const incident = incidentQuery(result.lastInsertRowid);
  req.app.get("io").emit("incident:created", incident);
  res.status(201).json({ incident });
});

router.get("/:id", (req, res) => {
  const incident = incidentQuery(req.params.id);
  if (!incident) return res.status(404).json({ message: "Incident not found." });
  if (!canSeeAll(req.user.role) && incident.reporter_id !== req.user.id && incident.assignee_id !== req.user.id) return res.status(403).json({ message: "Access denied." });
  const activities = db.prepare(`SELECT x.*, u.name user_name FROM activities x LEFT JOIN users u ON u.id=x.user_id WHERE incident_id=? ORDER BY x.created_at DESC`).all(req.params.id);
  const comments = db.prepare(`SELECT c.*, u.name user_name FROM comments c JOIN users u ON u.id=c.user_id WHERE incident_id=? ORDER BY c.created_at DESC`).all(req.params.id);
  res.json({ incident, activities, comments });
});

router.patch("/:id", (req, res) => {
  const io = req.app.get("io");
  const old = incidentQuery(req.params.id);
  if (!old) return res.status(404).json({ message: "Incident not found." });
  const { status, severity, assignee_id } = req.body || {};
  if (!canSeeAll(req.user.role) && old.assignee_id !== req.user.id) return res.status(403).json({ message: "Only the assigned engineer or a lead can update this incident." });
  if (status && !["Open","In Progress","Resolved"].includes(status)) return res.status(400).json({ message: "Invalid status." });
  if (severity && !["Critical","High","Medium","Low"].includes(severity)) return res.status(400).json({ message: "Invalid severity." });
  if (assignee_id !== undefined && !canSeeAll(req.user.role)) return res.status(403).json({ message: "Only a lead or admin can assign incidents." });
  if (assignee_id !== undefined && assignee_id !== null) {
    const person = db.prepare("SELECT id FROM users WHERE id=?").get(assignee_id);
    if (!person) return res.status(400).json({ message: "Assignee not found." });
  }
  const nextStatus = status || old.status;
  const resolvedAt = nextStatus === "Resolved" ? new Date().toISOString() : null;
  db.prepare(`UPDATE incidents SET status=?, severity=?, assignee_id=?, updated_at=CURRENT_TIMESTAMP, resolved_at=? WHERE id=?`)
    .run(nextStatus, severity || old.severity, assignee_id === undefined ? old.assignee_id : assignee_id, resolvedAt, req.params.id);
  if (status && status !== old.status) activity(old.id, req.user.id, "Status changed", `${old.status} → ${status}`);
  if (severity && severity !== old.severity) activity(old.id, req.user.id, "Severity changed", `${old.severity} → ${severity}`);
  if (assignee_id !== undefined && assignee_id !== old.assignee_id) {
    const assignee = assignee_id ? db.prepare("SELECT name FROM users WHERE id=?").get(assignee_id) : null;
    activity(old.id, req.user.id, "Assignee changed", assignee ? `Assigned to ${assignee.name}` : "Unassigned");
    notify(assignee_id, old.id, `You have been assigned incident #${old.id}: ${old.title}`, io);
    io.emit("incident:assigned", { incident_id: old.id, assignee_id });
  }
  const incident = incidentQuery(old.id);
  io.emit("incident:updated", incident);
  res.json({ incident });
});

router.post("/:id/comments", (req, res) => {
  const incident = incidentQuery(req.params.id);
  if (!incident) return res.status(404).json({ message: "Incident not found." });
  const { content } = req.body || {};
  if (!content?.trim()) return res.status(400).json({ message: "Comment cannot be empty." });
  const result = db.prepare("INSERT INTO comments (incident_id,user_id,content) VALUES (?,?,?)").run(incident.id, req.user.id, content.trim());
  activity(incident.id, req.user.id, "Comment added", content.trim().slice(0, 160));
  const comment = db.prepare("SELECT c.*,u.name user_name FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?").get(result.lastInsertRowid);
  req.app.get("io").emit("incident:updated", incidentQuery(incident.id));
  res.status(201).json({ comment });
});

export default router;
