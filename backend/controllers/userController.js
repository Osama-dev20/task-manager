const User = require("../models/User");
const Task = require("../models/Task");
const { ROLES, TEAM_ROLES } = require("../utils/roles");
const PUBLIC_FIELDS = "name email profileImageUrl role createdAt updatedAt";

const countTasks = async (userId) => {
  const [pendingTasks, inProgressTasks, completedTasks] = await Promise.all(
    ["Pending", "In Progress", "Completed"].map((status) =>
      Task.countDocuments({ assignedTo: userId, status })
    )
  );
  return { pendingTasks, inProgressTasks, completedTasks };
};

// GET /api/users (admin and manager read-only team directory)
const getUsers = async (req, res) => {
  const users = await User.find({ role: { $in: TEAM_ROLES } }).select(PUBLIC_FIELDS).sort({ name: 1 }).lean();
  const result = await Promise.all(
    users.map(async (user) => ({ ...user, ...(await countTasks(user._id)) }))
  );
  res.json(result);
};

// GET /api/users/:id  (admin)
const getUserById = async (req, res) => {
  const user = await User.findById(req.params.id).select(PUBLIC_FIELDS);
  if (!user) return res.status(404).json({ message: "User not found" });

  res.json(user);
};

// DELETE /api/users/:id  (admin)
const deleteUser = async (req, res) => {
  if (String(req.user._id) === req.params.id) {
    return res.status(400).json({ message: "You cannot delete yourself" });
  }

  // Do not allow account management actions to delete administrators.
  const user = await User.findOneAndDelete({ _id: req.params.id, role: { $in: TEAM_ROLES } });
  if (!user) return res.status(404).json({ message: "Team member not found (administrators cannot be removed here)" });

  await Task.updateMany({ assignedTo: user._id }, { $pull: { assignedTo: user._id } });
  res.json({ message: "User deleted successfully" });
};

// PUT /api/users/:id/role (admin)
// Role changes are restricted to existing members and managers.
// Signup and profile updates cannot set this field.
const updateUserRole = async (req, res) => {
  const { role } = req.body || {};
  if (![ROLES.MEMBER, ROLES.MANAGER].includes(role)) {
    return res.status(400).json({ message: "Role must be member or manager" });
  }
  if (String(req.user._id) === req.params.id) {
    return res.status(403).json({ message: "You cannot change your own role" });
  }
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $in: TEAM_ROLES } },
    { $set: { role } },
    { new: true, runValidators: true }
  ).select(PUBLIC_FIELDS);
  if (!user) {
    return res.status(404).json({ message: "Team member not found (administrators cannot be changed here)" });
  }
  return res.json({ message: "Role updated successfully", user });
};

module.exports = { getUsers, getUserById, deleteUser, updateUserRole };

