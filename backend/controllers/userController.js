const User = require("../models/User");
const Task = require("../models/Task");

const countTasks = async (userId) => {
  const [pendingTasks, inProgressTasks, completedTasks] = await Promise.all(
    ["Pending", "In Progress", "Completed"].map((status) =>
      Task.countDocuments({ assignedTo: userId, status })
    )
  );
  return { pendingTasks, inProgressTasks, completedTasks };
};

// GET /api/users  (admin)
const getUsers = async (req, res) => {
  const users = await User.find({ role: "member" }).lean();
  const result = await Promise.all(
    users.map(async (user) => ({ ...user, ...(await countTasks(user._id)) }))
  );
  res.json(result);
};

// GET /api/users/:id  (admin)
const getUserById = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });

  res.json(user);
};

// DELETE /api/users/:id  (admin)
const deleteUser = async (req, res) => {
  if (String(req.user._id) === req.params.id) {
    return res.status(400).json({ message: "You cannot delete yourself" });
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });

  await Task.updateMany({ assignedTo: user._id }, { $pull: { assignedTo: user._id } });
  res.json({ message: "User deleted successfully" });
};

module.exports = { getUsers, getUserById, deleteUser };
