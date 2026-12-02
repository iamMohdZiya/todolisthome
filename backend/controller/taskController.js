const Task = require("../model/Task");
const Issue = require("../model/Issue");

// GET /api/tasks - User-scoped tasks sorted by pinned first, then soonest deadline
exports.getTasks = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.status === "all") {
      // Return all statuses for this user
    } else if (req.query.status) {
      filter.status = req.query.status;
    } else {
      filter.status = { $ne: "completed" };
    }

    const tasks = await Task.find(filter)
      .populate(
        "linkedIssue",
        "title severity status clientOrModule reportedBy reportedDate"
      )
      .sort({ isPinned: -1, deadline: 1, createdAt: 1 });

    res.status(200).json({ count: tasks.length, tasks });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch tasks", error: err.message });
  }
};

// POST /api/tasks - Create user-owned task
exports.createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      taskDate,
      assignedBy,
      durationMinutes,
      deadline,
      isPinned,
      linkedIssue,
    } = req.body;

    if (linkedIssue) {
      const ownedIssue = await Issue.findOne({
        _id: linkedIssue,
        user: req.user._id,
      });
      if (!ownedIssue) {
        return res.status(404).json({ message: "Linked issue not found" });
      }
    }

    const mins = Number(durationMinutes) || 30;
    const computedDeadline = deadline
      ? new Date(deadline)
      : new Date(Date.now() + mins * 60 * 1000);
    const computedTaskDate = taskDate ? new Date(taskDate) : new Date();

    if (isNaN(computedDeadline.getTime())) {
      return res.status(400).json({ message: "Invalid deadline date" });
    }
    if (isNaN(computedTaskDate.getTime())) {
      return res.status(400).json({ message: "Invalid task date" });
    }

    const created = await Task.create({
      user: req.user._id,
      title,
      description,
      taskDate: computedTaskDate,
      assignedBy: String(assignedBy || "").trim(),
      durationMinutes: mins,
      deadline: computedDeadline,
      isPinned: Boolean(isPinned),
      linkedIssue: linkedIssue || null,
    });

    const task = await Task.findById(created._id).populate(
      "linkedIssue",
      "title severity status clientOrModule reportedBy reportedDate"
    );

    res.status(201).json({ task });
  } catch (err) {
    res.status(400).json({ message: "Failed to create task", error: err.message });
  }
};

// PATCH /api/tasks/:id - Update user-owned task, extend timer, pin, or complete
exports.updateTask = async (req, res) => {
  try {
    const existing = await Task.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!existing) {
      return res.status(404).json({ message: "Task not found" });
    }

    const allowedFields = [
      "title",
      "description",
      "taskDate",
      "assignedBy",
      "durationMinutes",
      "deadline",
      "isPinned",
      "status",
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (req.body.extendMinutes !== undefined) {
      const extraMins = Math.max(1, Number(req.body.extendMinutes) || 0);
      const baseMs = Math.max(
        Date.now(),
        new Date(existing.deadline).getTime()
      );
      updates.deadline = new Date(baseMs + extraMins * 60 * 1000);
      updates.durationMinutes = existing.durationMinutes + extraMins;
    }

    if (updates.status === "completed") {
      updates.completedAt = req.body.completedAt
        ? new Date(req.body.completedAt)
        : new Date();
    } else if (updates.status && updates.status !== "completed") {
      updates.completedAt = null;
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    ).populate(
      "linkedIssue",
      "title severity status clientOrModule reportedBy reportedDate"
    );

    if (
      task.status === "completed" &&
      task.linkedIssue &&
      req.body.resolveLinkedIssue
    ) {
      await Issue.findOneAndUpdate(
        { _id: task.linkedIssue._id || task.linkedIssue, user: req.user._id },
        { status: "resolved" }
      );
    }

    res.status(200).json({ task });
  } catch (err) {
    res.status(400).json({ message: "Failed to update task", error: err.message });
  }
};

// DELETE /api/tasks/:id
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.status(200).json({ message: "Task deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete task", error: err.message });
  }
};
