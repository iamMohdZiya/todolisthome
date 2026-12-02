

const Issue = require("../model/Issue");
const Task = require("../model/Task");

// GET /api/issues
exports.getIssues = async (req, res) => {
  try {
    const filter = {};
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
    const { title, description, clientOrModule, severity, reportedDate } = req.body;

    const issue = await Issue.create({
      title,
      description,
      clientOrModule,
      severity,
      reportedDate: reportedDate ? new Date(reportedDate) : new Date(),
    });

    res.status(201).json({ issue });
  } catch (err) {
    res.status(400).json({ message: "Failed to create issue", error: err.message });
  }
};

// PATCH /api/issues/:id
exports.updateIssue = async (req, res) => {
  try {
    const issue = await Issue.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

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
    const issue = await Issue.findByIdAndDelete(req.params.id);
    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }
    res.status(200).json({ message: "Issue deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete issue", error: err.message });
  }
};

// POST /api/issues/:id/promote - Turn a client issue into a timed To-Do task
exports.promoteIssueToTask = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ message: "Issue not found" });
    }

    const mins = Number(req.body.durationMinutes) || 45;
    const deadline = req.body.deadline
      ? new Date(req.body.deadline)
      : new Date(Date.now() + mins * 60 * 1000);

    const task = await Task.create({
      title: `[Bug] ${issue.title}`,
      description: issue.description,
      durationMinutes: mins,
      deadline,
      isPinned: issue.severity === "blocker" || issue.severity === "high",
      linkedIssue: issue._id,
    });

    issue.linkedTask = task._id;
    if (issue.status === "open") {
      issue.status = "in_progress";
    }
    await issue.save();

    res.status(201).json({ task, issue });
  } catch (err) {
    res.status(400).json({ message: "Failed to promote issue to task", error: err.message });
  }
};

