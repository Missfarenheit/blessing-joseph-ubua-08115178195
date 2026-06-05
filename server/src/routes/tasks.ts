import { Router } from "express";
import { db, type Task } from "../db.js";

export const tasksRouter = Router();

// GET /api/tasks?status=open&search=foo&assignee_id=1|unassigned
tasksRouter.get("/", (req, res) => {
  const { status, search, assignee_id } = req.query;

  let sql = "SELECT id, title, status, created_at, assignee_id FROM tasks WHERE 1 = 1";
  const params: unknown[] = [];

  if (typeof status === "string" && status) {
    sql += " AND status = ?";
    params.push(status);
  }

  if (typeof search === "string" && search) {
    sql += " AND lower(title) LIKE ?";
    params.push(`%${search.toLowerCase()}%`);
  }

  if (typeof assignee_id === "string" && assignee_id) {
    if (assignee_id === "unassigned") {
      sql += " AND assignee_id IS NULL";
    } else {
      sql += " AND assignee_id = ?";
      params.push(Number(assignee_id));
    }
  }

  sql += " ORDER BY created_at DESC, id DESC";

  const rows = db.prepare(sql).all(...params) as Task[];
  res.json(rows);
});

// POST /api/tasks  { title, assignee_id? }
tasksRouter.post("/", (req, res) => {
  const title = (req.body?.title ?? "").trim();
  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

  const assignee_id = req.body?.assignee_id ?? null;

  const result = db
    .prepare("INSERT INTO tasks (title, status, assignee_id) VALUES (?, 'open', ?)")
    .run(title, assignee_id);

  const created = db
    .prepare("SELECT id, title, status, created_at, assignee_id FROM tasks WHERE id = ?")
    .get(result.lastInsertRowid) as Task;

  res.status(201).json(created);
});

// PATCH /api/tasks/:id  { status?, assignee_id? }
tasksRouter.patch("/:id", (req, res) => {
  const id = Number(req.params.id);
  const { status, assignee_id } = req.body ?? {};

  const setClauses: string[] = [];
  const params: unknown[] = [];

  if (status !== undefined) {
    if (status !== "open" && status !== "done") {
      return res.status(400).json({ error: "status must be 'open' or 'done'" });
    }
    setClauses.push("status = ?");
    params.push(status);
  }

  if (assignee_id !== undefined) {
    setClauses.push("assignee_id = ?");
    params.push(assignee_id ?? null);
  }

  if (setClauses.length === 0) {
    return res.status(400).json({ error: "at least one of status or assignee_id is required" });
  }

  params.push(id);
  const result = db
    .prepare(`UPDATE tasks SET ${setClauses.join(", ")} WHERE id = ?`)
    .run(...params);

  if (result.changes === 0) {
    return res.status(404).json({ error: "task not found" });
  }

  const updated = db
    .prepare("SELECT id, title, status, created_at, assignee_id FROM tasks WHERE id = ?")
    .get(id) as Task;

  res.json(updated);
});
