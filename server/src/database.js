import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(here, "../pulseops.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('Admin','Team Lead','Engineer')),
  team TEXT DEFAULT 'Platform',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS incidents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL CHECK(severity IN ('Critical','High','Medium','Low')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK(status IN ('Open','In Progress','Resolved')),
  category TEXT NOT NULL DEFAULT 'Other',
  service TEXT DEFAULT 'General',
  reporter_id INTEGER NOT NULL REFERENCES users(id),
  assignee_id INTEGER REFERENCES users(id),
  response_deadline TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  resolved_at TEXT
);
CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id),
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  details TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  incident_id INTEGER REFERENCES incidents(id),
  message TEXT NOT NULL,
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS escalations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id),
  escalated_to INTEGER REFERENCES users(id),
  reason TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

const count = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
if (count === 0) {
  const insert = db.prepare("INSERT INTO users (name,email,password_hash,role,team) VALUES (?,?,?,?,?)");
  const seed = db.transaction(() => {
    insert.run("Aarav Sharma", "admin@pulseops.dev", bcrypt.hashSync("Admin@123", 10), "Admin", "Platform");
    insert.run("Priya Verma", "lead@pulseops.dev", bcrypt.hashSync("Lead@123", 10), "Team Lead", "Backend");
    insert.run("Rahul Mehta", "engineer@pulseops.dev", bcrypt.hashSync("Engineer@123", 10), "Engineer", "Backend");
    insert.run("Neha Kapoor", "neha@pulseops.dev", bcrypt.hashSync("Neha@123", 10), "Engineer", "Frontend");
  });
  seed();
  const admin = db.prepare("SELECT id FROM users WHERE email=?").get("admin@pulseops.dev").id;
  const lead = db.prepare("SELECT id FROM users WHERE email=?").get("lead@pulseops.dev").id;
  const engineer = db.prepare("SELECT id FROM users WHERE email=?").get("engineer@pulseops.dev").id;
  const addIncident = db.prepare(`INSERT INTO incidents
    (title,description,severity,status,category,service,reporter_id,assignee_id,response_deadline)
    VALUES (?,?,?,?,?,?,?,?,?)`);
  const now = Date.now();
  addIncident.run("Payment API returning 500 errors", "Customers are unable to complete checkout. Investigate the payment service logs and recent deployment.", "Critical", "In Progress", "Backend", "Payment API", admin, engineer, new Date(now - 60000).toISOString());
  addIncident.run("Product images loading slowly", "Images on product listing pages have unusually high response times.", "Medium", "Open", "Frontend", "Catalog", lead, null, new Date(now + 3600000).toISOString());
  addIncident.run("Database connection pool near limit", "Connection pool utilization has crossed the warning threshold.", "High", "Open", "Database", "PostgreSQL", admin, lead, new Date(now + 900000).toISOString());
}

export default db;
