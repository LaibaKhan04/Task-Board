import React from "react";

export default function TaskCard({ task, onUpdate, onDelete }) {
  return (
    <div className="task-card" style={{
      border: "1px solid #ddd", padding: "10px", borderRadius: "8px", marginBottom: "10px"
    }}>
      <h4>{task.title}</h4>
      <p>{task.description}</p>
      <button onClick={() => onUpdate(task)}>Edit</button>
      <button onClick={() => onDelete(task._id)}>Delete</button>
    </div>
  );
}
