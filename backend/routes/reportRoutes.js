const express = require("express");
const { exportTasks, exportUsers } = require("../controllers/reportController");
const { protect, adminOnly, managerOrAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.use(protect);

router.get("/tasks", managerOrAdmin, exportTasks);
router.get("/users", adminOnly, exportUsers);

module.exports = router;
