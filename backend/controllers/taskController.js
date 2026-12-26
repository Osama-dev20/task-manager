const Task = require("../models/Task");

const STATUSES = ["Pending", "In Progress", "Completed"];
const PRIORITIES = ["Low", "Medium", "High"];
const USER_FIELDS = "name email profileImageUrl";

// الحقول المسموح للأدمن بإرسالها
const FIELDS = [
  "title",
  "description",
  "priority",
  "dueDate",
  "assignedTo",
  "attachments",
  "todoChecklist",
];

const pickFields = (body = {}) =>
  Object.fromEntries(
    FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]])
  );

const isAssigned = (task, userId) =>
  task.assignedTo.some((id) => String(id._id || id) === String(userId));

const canAccess = (task, user) => user.role === "admin" || isAssigned(task, user._id);

// حساب نسبة الإنجاز والحالة من قائمة المهام الفرعية
const syncProgress = (task) => {
  const total = task.todoChecklist.length;
  if (!total) return;

  const done = task.todoChecklist.filter((item) => item.completed).length;
  task.progress = Math.round((done / total) * 100);
  task.status =
    done === total ? "Completed" : done > 0 ? "In Progress" : "Pending";
};

// يجلب المهمة ويتحقق من الصلاحية، ويرد بالخطأ إن لزم
const findTask = async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    res.status(404).json({ message: "Task not found" });
    return null;
  }

  if (!canAccess(task, req.user)) {
    res.status(403).json({ message: "Not allowed to access this task" });
    return null;
  }

  return task;
};

const countBy = async (filter, field, values) => {
  const counts = await Promise.all(
    values.map((value) => Task.countDocuments({ ...filter, [field]: value }))
  );
  return Object.fromEntries(values.map((value, i) => [value, counts[i]]));
};

const buildDashboard = async (filter) => {
  const [total, byStatus, byPriority, overdue, recentTasks] = await Promise.all([
    Task.countDocuments(filter),
    countBy(filter, "status", STATUSES),
    countBy(filter, "priority", PRIORITIES),
    Task.countDocuments({
      ...filter,
      status: { $ne: "Completed" },
      dueDate: { $lt: new Date() },
    }),
    Task.find(filter)
      .sort({ createdAt: -1 })
      .limit(10)
      .select("title status priority dueDate createdAt"),
  ]);

  return { total, byStatus, byPriority, overdue, recentTasks };
};

const scopeFor = (user) =>
  user.role === "admin" ? {} : { assignedTo: user._id };

// GET /api/tasks?status=Pending
const getTasks = async (req, res) => {
  const scope = scopeFor(req.user);
  const { status } = req.query;
  const filter = STATUSES.includes(status) ? { ...scope, status } : scope;

  const [tasks, total, summary] = await Promise.all([
    Task.find(filter).populate("assignedTo", USER_FIELDS).sort({ createdAt: -1 }),
    Task.countDocuments(scope),
    countBy(scope, "status", STATUSES),
  ]);

  res.json({ tasks, summary: { All: total, ...summary } });
};

// GET /api/tasks/dashboard  (admin)
const getDashboard = async (req, res) => {
  res.json(await buildDashboard({}));
};

// GET /api/tasks/user-dashboard
const getUserDashboard = async (req, res) => {
  res.json(await buildDashboard({ assignedTo: req.user._id }));
};

// GET /api/tasks/:id
const getTaskById = async (req, res) => {
  const task = await findTask(req, res);
  if (!task) return;

  await task.populate("assignedTo", USER_FIELDS);
  res.json(task);
};

// POST /api/tasks  (admin)
const createTask = async (req, res) => {
  const task = new Task({ ...pickFields(req.body), createdBy: req.user._id });
  syncProgress(task);
  await task.save();

  res.status(201).json({ message: "Task created successfully", task });
};

// PUT /api/tasks/:id  (admin)
const updateTask = async (req, res) => {
  const task = await findTask(req, res);
  if (!task) return;

  const data = pickFields(req.body);
  task.set(data);
  if (data.todoChecklist) syncProgress(task);
  await task.save();

  res.json({ message: "Task updated successfully", task });
};

// DELETE /api/tasks/:id  (admin)
const deleteTask = async (req, res) => {
  const task = await findTask(req, res);
  if (!task) return;

  await task.deleteOne();
  res.json({ message: "Task deleted successfully" });
};

// PUT /api/tasks/:id/status
const updateStatus = async (req, res) => {
  const task = await findTask(req, res);
  if (!task) return;

  const { status } = req.body || {};
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  task.status = status;

  if (status === "Completed") {
    task.todoChecklist.forEach((item) => (item.completed = true));
    task.progress = 100;
  }

  await task.save();
  res.json({ message: "Status updated", task });
};

// PUT /api/tasks/:id/todo
const updateChecklist = async (req, res) => {
  const task = await findTask(req, res);
  if (!task) return;

  const { todoChecklist } = req.body || {};
  if (!Array.isArray(todoChecklist)) {
    return res.status(400).json({ message: "todoChecklist must be an array" });
  }

  task.todoChecklist = todoChecklist;
  syncProgress(task);
  await task.save();
  await task.populate("assignedTo", USER_FIELDS);

  res.json({ message: "Checklist updated", task });
};

module.exports = {
  getTasks,
  getDashboard,
  getUserDashboard,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  updateStatus,
  updateChecklist,
};
