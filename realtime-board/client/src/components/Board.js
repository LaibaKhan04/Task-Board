import React, { useEffect, useState } from "react";
import io from "socket.io-client";
import API from "../api";
import TaskCard from "./TaskCard";
import ActivityFeed from "./ActivityFeed";

const socket = io("http://localhost:4000");

export default function Board() {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState({ title: "", description: "" });

  useEffect(() => {
    const fetchTasks = async () => {
      const res = await API.get("/tasks");
      setTasks(res.data);
    };
    fetchTasks();

    socket.on("taskCreated", (task) => setTasks((prev) => [...prev, task]));
    socket.on("updateTask", (task) =>
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)))
    );
    socket.on("deleteTask", (taskId) =>
      setTasks((prev) => prev.filter((t) => t._id !== taskId))
    );

    return () => {
      socket.off("taskCreated");
      socket.off("updateTask");
      socket.off("deleteTask");
    };
  }, []);

  const createTask = async () => {
    const res = await API.post("/tasks", newTask);
    socket.emit("taskCreated", { boardId: "main", task: res.data });
    setNewTask({ title: "", description: "" });
  };

  const deleteTask = async (id) => {
    await API.delete(`/tasks/${id}`);
    socket.emit("deleteTask", { boardId: "main", taskId: id });
  };

  return (
    <div className="board-container">
      <div className="task-board">
        <h2>Task Board</h2>
        <div className="task-inputs">
          <input
            placeholder="Task Title"
            value={newTask.title}
            onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
          />
          <input
            placeholder="Task Description"
            value={newTask.description}
            onChange={(e) =>
              setNewTask({ ...newTask, description: e.target.value })
            }
          />
          <button onClick={createTask}>Add Task</button>
        </div>

        <div className="task-list">
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} onDelete={deleteTask} />
          ))}
        </div>
      </div>

      <ActivityFeed />
    </div>
  );
}
