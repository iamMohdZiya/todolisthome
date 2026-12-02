const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Issue title is required"],
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      required: [true, "Issue description is required"],
      trim: true,
    },
    clientOrModule: {
      type: String,
      trim: true,
      default: "General",
    },
    reportedBy: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "blocker"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved"],
      default: "open",
      index: true,
    },
    reportedDate: {
      type: Date,
      default: Date.now,
    },
    linkedTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

issueSchema.index({ user: 1, status: 1, reportedDate: -1 });

module.exports = mongoose.model("Issue", issueSchema);