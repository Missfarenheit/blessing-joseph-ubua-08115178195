import type { Task, User } from "../api.js";

export function TaskList({
  tasks,
  onToggle,
  users,
  onAssign,
}: {
  tasks: Task[];
  onToggle: (task: Task) => void;
  users: User[];
  onAssign: (taskId: number, assigneeId: number | null) => void;
}) {
  if (tasks.length === 0) {
    return <p style={{ color: "#888" }}>No tasks.</p>;
  }

  return (
    <ul style={{ listStyle: "none", padding: 0 }}>
      {tasks.map((task) => (
        <li
          key={task.id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 0",
            borderBottom: "1px solid #eee",
          }}
        >
          <input
            type="checkbox"
            checked={task.status === "done"}
            onChange={() => onToggle(task)}
          />
          <span
            style={{
              flex: 1,
              textDecoration: task.status === "done" ? "line-through" : "none",
              color: task.status === "done" ? "#999" : "#222",
            }}
          >
            {task.title}
          </span>
          <select
            value={task.assignee_id ?? ""}
            onChange={(e) => onAssign(task.id, e.target.value === "" ? null : Number(e.target.value))}
            style={{ padding: "4px 6px", fontSize: "0.85em" }}
          >
            <option value="">Unassigned</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}
