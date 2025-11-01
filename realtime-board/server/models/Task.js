const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  status: {
    type: String,
    enum: ["Backlog", "In Progress", "Review", "Done"],
    default: "Backlog"
  }
}, { timestamps: true });

module.exports = mongoose.model("Task", taskSchema);
