const Issue = require("../model/Issue");
const Task = require("../model/Task");

// GET /api/issues - User-scoped issues
exports.getIssues = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.severity) filter.severity = req.query.severity;

    const issues = await Issue.find(filter)
      .populate("linkedTask", "title deadline status")
      .sort({ reportedDate: -1, createdAt: -1 });

    res.status(200).json({ count: issues.length, issues });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch issues", error: err.message });
  }
};

// POST /api/issues
exports.createIssue = async (req, res) => {
  try {
    const {
      title,
      description,
      clientOrModule,
      reportedBy,
      severity,
      reportedDate,
    } = req.body;

    const parsedDate = reportedDate ? new Date(reportedDate) : new Date();
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: "Invalid reported date" });
    }

    const issue = await Issue.create({
      user: req.user._id,
      title,
      description,
      clientOrModule,
      reportedBy: String(reportedBy || "").trim(),
      severity,
      reportedDate: parsedDate,
    });

    res.status(201).json({ issue });
  } catch (err) {
    res.status(400).json({ message: "Failed to create issue", error: err.message });
  }
};

// PATCH /api/issues/:id
exports.updateIssue = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "clientOrModule",
      "reportedBy",
      "severity",
      "status",
      "reportedDate",
      "resolutionNotes",
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const issue = await Issue.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    ).populate("linkedTask", "title deadline status");

    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    res.status(200).json({ issue });
  } catch (err) {
    res.status(400).json({ message: "Failed to update issue", error: err.message });
  }
};

// DELETE /api/issues/:id
exports.deleteIssue = async (req, res) => {
  try {
    const issue = await Issue.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }
    if (issue.status === "resolved") {
      return res.status(400).json({ message: "Resolved bugs cannot be deleted" });
    }
    await Issue.deleteOne({ _id: issue._id, user: req.user._id });
    res.status(200).json({ message: "Issue deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete issue", error: err.message });
  }
};

// POST /api/issues/:id/promote - Turn user's issue into a timed To-Do task
exports.promoteIssueToTask = async (req, res) => {
  try {
    const issue = await Issue.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }
    if (issue.status === "resolved") {
      return res
        .status(400)
        .json({ message: "Resolved bugs cannot be escalated again" });
    }

    const mins = Number(req.body.durationMinutes) || 45;
    const deadline = req.body.deadline
      ? new Date(req.body.deadline)
      : new Date(Date.now() + mins * 60 * 1000);

    const createdTask = await Task.create({
      user: req.user._id,
      createdBy: req.user._id,
      title: `[Bug] ${issue.title}`,
      description: issue.description,
      taskDate: issue.reportedDate || new Date(),
      assignedBy: issue.reportedBy || "",
      durationMinutes: mins,
      deadline,
      isPinned: issue.severity === "blocker" || issue.severity === "high",
      linkedIssue: issue._id,
    });

    issue.linkedTask = createdTask._id;
    if (issue.status === "open") {
      issue.status = "in_progress";
    }
    await issue.save();

    const [task, populatedIssue] = await Promise.all([
      Task.findById(createdTask._id).populate([
        { path: "user", select: "name email avatarColor" },
        { path: "createdBy", select: "name email avatarColor" },
        {
          path: "linkedIssue",
          select: "title severity status clientOrModule reportedBy reportedDate",
        },
      ]),
      Issue.findById(issue._id).populate("linkedTask", "title deadline status"),
    ]);

    res.status(201).json({ task, issue: populatedIssue });
  } catch (err) {
    res
      .status(400)
      .json({ message: "Failed to promote issue to task", error: err.message });
  }
};
