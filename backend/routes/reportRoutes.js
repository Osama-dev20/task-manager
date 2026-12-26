const express = require("express");
const { exportTasks, exportUsers } = require("../controllers/reportController");
const { protect, adminOnly } = require("../middlewares/authMiddleware");

const router = express.Router();
router.use(protect, adminOnly);

router.get("/tasks", exportTasks);
router.get("/users", exportUsers);

module.exports = router;
