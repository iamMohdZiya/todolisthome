const express = require("express");
const router = express.Router();
const authController = require("../controller/authController");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/refresh", authController.refresh);

router.post("/logout", protect, authController.logout);
router.get("/me", protect, authController.getMe);
router.get("/users", protect, authController.listUsers);
router.get("/sessions", protect, authController.getSessions);
router.delete("/sessions", protect, authController.revokeOtherSessions);
router.delete("/sessions/:id", protect, authController.revokeSession);

module.exports = router;
