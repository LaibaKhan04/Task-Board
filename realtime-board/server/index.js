// index.js (Improved Version)
require("dotenv").config();
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const cors = require("cors");
const { Server } = require("socket.io");

// Initialize express
const app = express();
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err.message));

// Models
const Task = require("./models/Task");
const Activity = require("./models/Activity");

// REST API routes
// --------------------------

// Get all tasks
app.get("/tasks", async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new task
app.post("/tasks", async (req, res) => {
  try {
    const task = await Task.create(req.body);
    await Activity.create({
      message: `🟢 Task created: ${task.title}`,
      taskId: task._id,
    });
    io.emit("taskCreated", task);
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update task (title, desc, status, etc.)
app.put("/tasks/:id", async (req, res) => {
  try {
    const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ error: "Task not found" });

    await Activity.create({
      message: `🟡 Task updated: ${updated.title}`,
      taskId: updated._id,
    });
    io.emit("updateTask", updated);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete task
app.delete("/tasks/:id", async (req, res) => {
  try {
    const deleted = await Task.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Task not found" });

    await Activity.create({
      message: `🔴 Task deleted: ${deleted.title}`,
      taskId: deleted._id,
    });
    io.emit("deleteTask", deleted._id);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get activity logs
app.get("/activities", async (req, res) => {
  try {
    const logs = await Activity.find().sort({ createdAt: -1 }).limit(50);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// HTTP server + Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

// Socket.io logic
// --------------------------
io.on("connection", (socket) => {
  console.log("🟢 User connected:", socket.id);

  // Join a specific board
  socket.on("joinBoard", (boardId) => {
    socket.join(boardId);
    console.log(`📂 User joined board: ${boardId}`);
  });

  // Create task (real-time)
  socket.on("createTask", async (data) => {
    const { boardId, task } = data;
    try {
      const created = await Task.create(task);
      await Activity.create({ message: `🟢 Task created: ${created.title}`, taskId: created._id });
      io.to(boardId).emit("taskCreated", created);
    } catch (error) {
      console.error("Create Task Error:", error.message);
    }
  });

  // Update task (real-time)
  socket.on("updateTask", async (data) => {
    const { boardId, taskId, updates } = data;
    try {
      const updated = await Task.findByIdAndUpdate(taskId, updates, { new: true });
      await Activity.create({ message: `🟡 Task updated: ${updated.title}`, taskId: updated._id });
      io.to(boardId).emit("updateTask", updated);
    } catch (error) {
      console.error("Update Task Error:", error.message);
    }
  });

  // Delete task (real-time)
  socket.on("deleteTask", async (data) => {
    const { boardId, taskId } = data;
    try {
      const deleted = await Task.findByIdAndDelete(taskId);
      await Activity.create({ message: `🔴 Task deleted: ${taskId}`, taskId });
      io.to(boardId).emit("deleteTask", taskId);
    } catch (error) {
      console.error("Delete Task Error:", error.message);
    }
  });

  socket.on("disconnect", () => {
    console.log("🔴 User disconnected:", socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
