// index.js
require("dotenv").config();
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const cors = require("cors");
const { Server } = require("socket.io");

// Create express app
const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log("✅ Mongo connected"))
  .catch((err) => console.error("❌ Mongo connection error:", err.message));

// Import models
const Task = require("./models/Task");
const Activity = require("./models/Activity");

// REST endpoints
app.get("/tasks", async (req, res) => {
  const tasks = await Task.find();
  res.json(tasks);
});

app.post("/tasks", async (req, res) => {
  const task = await Task.create(req.body);
  await Activity.create({ message: `Task created: ${task.title}`, taskId: task._id });
  res.json(task);
});

app.get("/activities", async (req, res) => {
  const logs = await Activity.find().sort({ createdAt: -1 }).limit(50);
  res.json(logs);
});

app.put("/tasks/:id", async (req, res) => {
  const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
  await Activity.create({ message: `Task updated: ${updated.title}`, taskId: updated._id });
  res.json(updated);
});

app.delete("/tasks/:id", async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  await Activity.create({ message: `Task deleted: ${req.params.id}`, taskId: req.params.id });
  res.json({ ok: true });
});

// Create HTTP server
const server = http.createServer(app);

// Setup Socket.io
const io = new Server(server, { cors: { origin: "*" } });

io.on("connection", (socket) => {
  console.log("🟢 user connected:", socket.id);

  socket.on("joinBoard", (boardId) => {
    socket.join(boardId);
  });

  socket.on("taskCreated", async ({ boardId, task }) => {
    const created = await Task.create(task);
    await Activity.create({ message: `Task created: ${created.title}`, taskId: created._id });
    io.to(boardId).emit("taskCreated", created);
  });

  socket.on("updateTask", async ({ boardId, taskId, updates }) => {
    const updated = await Task.findByIdAndUpdate(taskId, updates, { new: true });
    await Activity.create({ message: `Task updated: ${updated.title}`, taskId: updated._id });
    io.to(boardId).emit("updateTask", updated);
  });

  socket.on("deleteTask", async ({ boardId, taskId }) => {
    await Task.findByIdAndDelete(taskId);
    await Activity.create({ message: `Task deleted: ${taskId}`, taskId });
    io.to(boardId).emit("deleteTask", taskId);
  });

  socket.on("disconnect", () => console.log("🔴 user disconnected:", socket.id));
});

// Start server
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
