const express = require("express");
const router = express.Router();
const taskController = require("../controller/taskController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.route("/").get(taskController.getTasks).post(taskController.createTask);
router.route("/:id").patch(taskController.updateTask).delete(taskController.deleteTask);

module.exports = router;
