const express = require("express");
const c = require("../controllers/taskController");
const { protect, adminOnly, managerOrAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.use(protect);

router.get("/dashboard", managerOrAdmin, c.getDashboard);
router.get("/user-dashboard", c.getUserDashboard);

router.route("/").get(c.getTasks).post(managerOrAdmin, c.createTask);
router
  .route("/:id")
  .get(c.getTaskById)
  .put(managerOrAdmin, c.updateTask)
  .delete(adminOnly, c.deleteTask);

router.put("/:id/status", c.updateStatus);
router.put("/:id/todo", c.updateChecklist);

module.exports = router;
