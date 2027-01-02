const express = require("express");
const { getUsers, getUserById, deleteUser, updateUserRole } = require("../controllers/userController");
const { protect, adminOnly, managerOrAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.use(protect);
router.get("/", managerOrAdmin, getUsers);
router.put("/:id/role", adminOnly, updateUserRole);
router.route("/:id").get(adminOnly, getUserById).delete(adminOnly, deleteUser);

module.exports = router;
