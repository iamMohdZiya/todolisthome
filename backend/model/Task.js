
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    taskDate: {
      type: Date,
      default: Date.now,
    },
    assignedBy: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    deadline: {
      type: Date,
      required: [true, "Task deadline is required"],
      index: true,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed"],
      default: "pending",
      index: true,
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    progressNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    progressUpdatedAt: {
      type: Date,
      default: null,
    },
    progressUpdates: [
      {
        progress: { type: Number, min: 0, max: 100, required: true },
        status: {
          type: String,
          enum: ["pending", "in_progress", "completed"],
          required: true,
        },
        note: { type: String, trim: true, maxlength: 300, default: "" },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    linkedIssue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Issue",
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, status: 1, isPinned: -1, deadline: 1 });

module.exports = mongoose.model("Task", taskSchema);