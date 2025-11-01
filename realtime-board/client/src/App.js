import React, { useEffect, useState } from "react";
import axios from "axios";
import io from "socket.io-client";
import "./App.css";

const socket = io("http://localhost:4000");

const columns = ["Backlog", "In Progress", "Review", "Done"];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ title: "", description: "" });

  useEffect(() => {
    fetchTasks();

    socket.on("taskCreated", (task) => {
      setTasks((prev) => [...prev, task]);
    });
    socket.on("updateTask", (updated) => {
      setTasks((prev) => prev.map(t => t._id === updated._id ? updated : t));
    });
    socket.on("deleteTask", (id) => {
      setTasks((prev) => prev.filter(t => t._id !== id));
    });

    return () => {
      socket.off("taskCreated");
      socket.off("updateTask");
      socket.off("deleteTask");
    };
  }, []);

  async function fetchTasks() {
    const res = await axios.get("http://localhost:4000/tasks");
    setTasks(res.data);
  }

  async function createTask(e) {
    e.preventDefault();
    const res = await axios.post("http://localhost:4000/tasks", form);
    socket.emit("taskCreated", { task: res.data });
    setForm({ title: "", description: "" });
  }

  async function changeStatus(id, newStatus) {
    const res = await axios.put(`http://localhost:4000/tasks/${id}`, { status: newStatus });
    socket.emit("updateTask", { taskId: id, updates: { status: newStatus } });
    setTasks((prev) => prev.map(t => t._id === id ? res.data : t));
  }

  async function deleteTask(id) {
    await axios.delete(`http://localhost:4000/tasks/${id}`);
    socket.emit("deleteTask", { taskId: id });
  }

  return (
    <div className="board">
      <form className="create-form" onSubmit={createTask}>
        <input
          placeholder="Task Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <button type="submit">Add Task</button>
      </form>

      <div className="columns">
        {columns.map((col) => (
          <div key={col} className="column">
            <h2>{col}</h2>
            {tasks
              .filter((t) => t.status === col)
              .map((task) => (
                <div className="task-card" key={task._id}>
                  <h3>{task.title}</h3>
                  <p>{task.description}</p>
                  <div className="task-buttons">
                    {columns.map((status) =>
                      status !== task.status ? (
                        <button key={status} onClick={() => changeStatus(task._id, status)}>
                          Move to {status}
                        </button>
                      ) : null
                    )}
                    <button className="delete-btn" onClick={() => deleteTask(task._id)}>Delete</button>
                  </div>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
