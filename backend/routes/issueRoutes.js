const express = require("express");
const router = express.Router();
const issueController = require("../controller/issueController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.route("/").get(issueController.getIssues).post(issueController.createIssue);
router
  .route("/:id")
  .patch(issueController.updateIssue)
  .delete(issueController.deleteIssue);
router.post("/:id/promote", issueController.promoteIssueToTask);

module.exports = router;
