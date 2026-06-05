import { useState } from "react";
import { createTask } from "../api.js";

export function NewTaskForm({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    if (submitting) return;
    setSubmitting(true);
    try {
      await createTask(title.trim());
      setTitle("");
      onCreated();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="New task..."
        style={{ flex: 1, padding: 8 }}
      />
      <button type="submit" disabled={submitting} style={{ padding: "8px 16px" }}>
        Add
      </button>
    </form>
  );
}
