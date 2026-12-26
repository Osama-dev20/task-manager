const express = require("express");
const { getUsers, getUserById, deleteUser } = require("../controllers/userController");
const { protect, adminOnly } = require("../middlewares/authMiddleware");

const router = express.Router();
router.use(protect, adminOnly);

router.get("/", getUsers);
router.route("/:id").get(getUserById).delete(deleteUser);

module.exports = router;
