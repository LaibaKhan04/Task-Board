// index.js
import dotenv from "dotenv";
dotenv.config();
require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.use(express.json());

// connect to MongoDB
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser:true, useUnifiedTopology:true })
  .then(()=> console.log('Mongo connected'))
  .catch(err => console.error(err));

// import models (we'll create them next)
const Task = require('./models/Task');
const Activity = require('./models/Activity');

// REST routes (basic)
app.get('/tasks', async (req, res) => {
  const tasks = await Task.find();
  res.json(tasks);
});

app.post('/tasks', async (req, res) => {
  const task = await Task.create(req.body);
  // add activity
  await Activity.create({ message: `Task created: ${task.title}`, taskId: task._id });
  res.json(task);
});

// get activity logs
app.get('/activities', async (req, res) => {
  const logs = await Activity.find().sort({ createdAt: -1 }).limit(50);
  res.json(logs);
});

// update task
app.put('/tasks/:id', async (req, res) => {
  const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
  await Activity.create({ message: `Task updated: ${updated.title}`, taskId: updated._id });
  res.json(updated);
});

// delete task
app.delete('/tasks/:id', async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  await Activity.create({ message: `Task deleted: ${req.params.id}`, taskId: req.params.id });
  res.json({ ok: true });
});


// More REST endpoints will be added: update, delete, assign...

const server = http.createServer(app);

// Socket.io
const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  console.log('a user connected', socket.id);

  socket.on('joinBoard', (boardId) => {
    socket.join(boardId);
  });

  // When a client sends a "taskCreated" event
  socket.on('taskCreated', async ({ boardId, task }) => {
    const created = await Task.create(task);
    await Activity.create({ message: `Task created: ${created.title}`, taskId: created._id });
    io.to(boardId).emit('taskCreated', created); // broadcast to others in board
  });

  socket.on('updateTask', async ({ boardId, taskId, updates }) => {
    const updated = await Task.findByIdAndUpdate(taskId, updates, { new: true });
    await Activity.create({ message: `Task updated: ${updated.title}`, taskId: updated._id });
    io.to(boardId).emit('updateTask', updated);
  });

  socket.on('deleteTask', async ({ boardId, taskId }) => {
    await Task.findByIdAndDelete(taskId);
    await Activity.create({ message: `Task deleted: ${taskId}`, taskId });
    io.to(boardId).emit('deleteTask', taskId);
  });

  socket.on('disconnect', () => console.log('user disconnected', socket.id));
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server running on ${PORT}`));
