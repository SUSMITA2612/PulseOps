import { Router } from "express";
import db from "../database.js";
import { allowRoles } from "../middleware/auth.js";

const router = Router();

router.get("/users", (req, res) => {
  const users = db.prepare("SELECT id,name,email,role,team FROM users ORDER BY name").all();
  res.json({ users });
});

router.get("/notifications", (req, res) => {
  const notifications = db.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 30").all(req.user.id);
  res.json({ notifications });
});

router.patch("/notifications/:id/read", (req, res) => {
  db.prepare("UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?").run(req.params.id, req.user.id);
  res.json({ success: true });
});

router.get("/analytics", (req, res) => {
  const scope = req.user.role === "Admin" || req.user.role === "Team Lead" ? "" : " WHERE reporter_id=? OR assignee_id=?";
  const params = scope ? [req.user.id, req.user.id] : [];
  const rows = db.prepare(`SELECT * FROM incidents${scope}`).all(...params);
  const count = (fn) => rows.filter(fn).length;
  const total = rows.length;
  const resolved = count(i => i.status === "Resolved");
  const open = count(i => i.status !== "Resolved");
  const bySeverity = ["Critical","High","Medium","Low"].map(name => ({ name, value: count(i => i.severity === name) }));
  const byStatus = ["Open","In Progress","Resolved"].map(name => ({ name, value: count(i => i.status === name) }));
  const recent = db.prepare(`SELECT strftime('%Y-%m-%d',created_at) day, COUNT(*) count FROM incidents${scope} GROUP BY day ORDER BY day DESC LIMIT 7`).all(...params).reverse();
  const teamWorkload = db.prepare(`SELECT u.name, COUNT(i.id) count FROM users u LEFT JOIN incidents i ON i.assignee_id=u.id AND i.status!='Resolved' WHERE u.role='Engineer' GROUP BY u.id ORDER BY count DESC`).all();
  res.json({ metrics: { total, open, resolved, critical: count(i => i.severity === "Critical"), resolutionRate: total ? Math.round(resolved / total * 100) : 0 }, bySeverity, byStatus, recent, teamWorkload });
});

export default router;
