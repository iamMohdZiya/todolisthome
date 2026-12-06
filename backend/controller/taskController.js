const Task = require("../model/Task");
const Issue = require("../model/Issue");
const User = require("../model/User");

const TASK_POPULATE = [
  { path: "user", select: "name email avatarColor" },
  { path: "createdBy", select: "name email avatarColor" },
  { path: "progressUpdates.updatedBy", select: "name email avatarColor" },
  {
    path: "linkedIssue",
    select: "title severity status clientOrModule reportedBy reportedDate",
  },
];

// GET /api/tasks - User-scoped tasks (or delegated tasks created by user for others)
exports.getTasks = async (req, res) => {
  try {
    const scope = String(req.query.scope || "mine");
    const filter =
      scope === "delegated"
        ? { createdBy: req.user._id, user: { $ne: req.user._id } }
        : { user: req.user._id };

    if (req.query.status === "all") {
      // Return all statuses
    } else if (req.query.status) {
      filter.status = req.query.status;
    } else if (scope !== "delegated") {
      filter.status = { $ne: "completed" };
    }

    const tasks = await Task.find(filter)
      .populate(TASK_POPULATE)
      .sort({ isPinned: -1, deadline: 1, createdAt: 1 });

    res.status(200).json({ count: tasks.length, tasks });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch tasks", error: err.message });
  }
};

// POST /api/tasks - Create task for self or assign to another registered user
exports.createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      taskDate,
      assignedBy,
      assigneeId,
      durationMinutes,
      deadline,
      isPinned,
      linkedIssue,
    } = req.body;

    let targetUser = req.user;
    if (assigneeId && String(assigneeId) !== String(req.user._id)) {
      const found = await User.findById(assigneeId).select(
        "name email avatarColor"
      );
      if (!found) {
        return res.status(404).json({ message: "Selected assignee not found" });
      }
      targetUser = found;
    }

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

    const isDelegated = String(targetUser._id) !== String(req.user._id);
    const trimmedAssignedBy = String(assignedBy || "").trim();
    const resolvedAssignedBy =
      trimmedAssignedBy || (isDelegated ? req.user.name : "");

    const created = await Task.create({
      user: targetUser._id,
      createdBy: req.user._id,
      title,
      description,
      taskDate: computedTaskDate,
      assignedBy: resolvedAssignedBy,
      durationMinutes: mins,
      deadline: computedDeadline,
      isPinned: Boolean(isPinned),
      linkedIssue: linkedIssue || null,
    });

    const task = await Task.findById(created._id).populate(TASK_POPULATE);

    res.status(201).json({ task });
  } catch (err) {
    res.status(400).json({ message: "Failed to create task", error: err.message });
  }
};

// PATCH /api/tasks/:id - Update task (allowed for assignee or creator)
exports.updateTask = async (req, res) => {
  try {
    const existing = await Task.findOne({
      _id: req.params.id,
      $or: [{ user: req.user._id }, { createdBy: req.user._id }],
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

    if (req.body.assigneeId !== undefined) {
      const target = await User.findById(req.body.assigneeId);
      if (!target) {
        return res.status(404).json({ message: "Selected assignee not found" });
      }
      updates.user = target._id;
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

    if (req.body.progress !== undefined) {
      const parsedProgress = Number(req.body.progress);
      if (Number.isNaN(parsedProgress)) {
        return res.status(400).json({ message: "Invalid progress value" });
      }
      updates.progress = Math.max(0, Math.min(100, Math.round(parsedProgress)));
    }

    if (req.body.progressNote !== undefined) {
      updates.progressNote = String(req.body.progressNote).trim().slice(0, 300);
    }

    let nextStatus = updates.status || existing.status;
    let nextProgress =
      updates.progress !== undefined ? updates.progress : existing.progress ?? 0;

    if (updates.status === "completed") {
      nextProgress = 100;
      updates.progress = 100;
      updates.completedAt = req.body.completedAt
        ? new Date(req.body.completedAt)
        : new Date();
    } else if (
      updates.progress === 100 &&
      updates.status === undefined
    ) {
      nextStatus = "completed";
      updates.status = "completed";
      updates.completedAt = new Date();
    } else if (
      updates.status === "pending" &&
      existing.status === "completed" &&
      req.body.progress === undefined &&
      existing.progress === 100
    ) {
      nextProgress = 0;
      updates.progress = 0;
      updates.completedAt = null;
    } else {
      if (
        updates.progress !== undefined &&
        nextProgress > 0 &&
        nextProgress < 100 &&
        nextStatus === "pending" &&
        updates.status === undefined
      ) {
        nextStatus = "in_progress";
        updates.status = "in_progress";
      }
      if (updates.status && updates.status !== "completed") {
        updates.completedAt = null;
      }
    }

    const progressChanged =
      updates.progress !== undefined && updates.progress !== (existing.progress ?? 0);
    const noteChanged =
      updates.progressNote !== undefined &&
      updates.progressNote !== (existing.progressNote || "");
    const statusChanged =
      updates.status !== undefined && updates.status !== existing.status;

    const updateDoc = { $set: updates };
    if (progressChanged || noteChanged || statusChanged) {
      const now = new Date();
      updates.progressUpdatedAt = now;
      updateDoc.$push = {
        progressUpdates: {
          $each: [
            {
              progress: nextProgress,
              status: nextStatus,
              note:
                updates.progressNote !== undefined
                  ? updates.progressNote
                  : existing.progressNote || "",
              updatedBy: req.user._id,
              createdAt: now,
            },
          ],
          $slice: -20,
        },
      };
    }

    const updatedRaw = await Task.findByIdAndUpdate(existing._id, updateDoc, {
      new: true,
      runValidators: true,
    });

    if (updatedRaw.linkedIssue) {
      const ownerIds = [existing.user, existing.createdBy].filter(Boolean);
      if (
        updatedRaw.status === "completed" &&
        req.body.resolveLinkedIssue !== false
      ) {
        await Issue.findOneAndUpdate(
          { _id: updatedRaw.linkedIssue, user: { $in: ownerIds } },
          { status: "resolved" }
        );
      } else if (
        existing.status === "completed" &&
        updatedRaw.status !== "completed"
      ) {
        await Issue.findOneAndUpdate(
          {
            _id: updatedRaw.linkedIssue,
            user: { $in: ownerIds },
            status: "resolved",
          },
          { status: "in_progress" }
        );
      }
    }

    const task = await Task.findById(updatedRaw._id).populate(TASK_POPULATE);

    res.status(200).json({ task });
  } catch (err) {
    res.status(400).json({ message: "Failed to update task", error: err.message });
  }
};

// DELETE /api/tasks/:id (allowed for assignee or creator)
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      $or: [{ user: req.user._id }, { createdBy: req.user._id }],
    });
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.status(200).json({ message: "Task deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete task", error: err.message });
  }
};
