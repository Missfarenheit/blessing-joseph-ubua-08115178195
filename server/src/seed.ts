import { db } from "./db.js";

// Wipe and reseed so re-running gives a clean slate.
db.exec("DELETE FROM tasks;");
db.exec("DELETE FROM users;");
db.exec("DELETE FROM sqlite_sequence WHERE name IN ('tasks','users');");

const users = [
  { name: "Ada Obi", email: "ada@example.com" },
  { name: "Bayo Tunde", email: "bayo@example.com" },
  { name: "Chioma Eze", email: "chioma@example.com" },
  { name: "Daniel Park", email: "daniel@example.com" },
];

const insertUser = db.prepare("INSERT INTO users (name, email) VALUES (?, ?)");
const userIds: Record<string, number> = {};
for (const u of users) {
  const result = insertUser.run(u.name, u.email);
  userIds[u.name] = Number(result.lastInsertRowid);
}

const tasks = [
  { title: "Set up CI pipeline", status: "open", assignee: "Ada Obi" },
  { title: "Write onboarding docs", status: "done", assignee: "Bayo Tunde" },
  { title: "Fix flaky login test", status: "open", assignee: "Ada Obi" },
  { title: "Review Q3 roadmap", status: "open", assignee: null },
  { title: "Upgrade Node to LTS", status: "done", assignee: "Daniel Park" },
  { title: "Plan team offsite", status: "open", assignee: "Chioma Eze" },
];

const insertTask = db.prepare("INSERT INTO tasks (title, status, assignee_id) VALUES (?, ?, ?)");
for (const t of tasks) {
  const assignee_id = t.assignee ? userIds[t.assignee] : null;
  insertTask.run(t.title, t.status, assignee_id);
}

console.log(`Seeded ${users.length} users and ${tasks.length} tasks.`);
