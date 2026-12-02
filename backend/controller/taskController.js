const Task = require("../model/Task");
const Issue = require("../model/Issue");

// GET /api/tasks - Sorted by pinned first, then soonest deadline
exports.getTasks = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    } else {
      filter.status = { $ne: "completed" };
    }

    const tasks = await Task.find(filter)
      .populate("linkedIssue", "title severity status clientOrModule")
      .sort({ isPinned: -1, deadline: 1, createdAt: 1 });

    res.status(200).json({ count: tasks.length, tasks });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch tasks", error: err.message });
  }
};

// POST /api/tasks - Create task with either explicit deadline or durationMinutes
exports.createTask = async (req, res) => {
  try {
    const { title, description, durationMinutes, deadline, isPinned, linkedIssue } = req.body;

    const mins = Number(durationMinutes) || 30;
    const computedDeadline = deadline
      ? new Date(deadline)
      : new Date(Date.now() + mins * 60 * 1000);

    if (isNaN(computedDeadline.getTime())) {
      return res.status(400).json({ message: "Invalid deadline date" });
    }

    const task = await Task.create({
      title,
      description,
      durationMinutes: mins,
      deadline: computedDeadline,
      isPinned: Boolean(isPinned),
      linkedIssue: linkedIssue || null,
    });

    res.status(201).json({ task });
  } catch (err) {
    res.status(400).json({ message: "Failed to create task", error: err.message });
  }
};

// PATCH /api/tasks/:id - Update task, reset/extend timer, pin, or complete
exports.updateTask = async (req, res) => {
  try {
    const updates = { ...req.body };

    if (updates.status === "completed" && !updates.completedAt) {
      updates.completedAt = new Date();
    }

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // If task is completed and linked to an issue, optionally mark issue in_progress/resolved
    if (task.status === "completed" && task.linkedIssue && req.body.resolveLinkedIssue) {
      await Issue.findByIdAndUpdate(task.linkedIssue, { status: "resolved" });
    }

    res.status(200).json({ task });
  } catch (err) {
    res.status(400).json({ message: "Failed to update task", error: err.message });
  }
};

// DELETE /api/tasks/:id
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.status(200).json({ message: "Task deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete task", error: err.message });
  }
};