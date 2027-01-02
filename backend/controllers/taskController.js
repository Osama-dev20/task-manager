const Task = require("../models/Task");
const { canManageTasks, canAccessTask, taskScopeFor } = require("../utils/roles");

const STATUSES = ["Pending", "In Progress", "Completed"];
const PRIORITIES = ["Low", "Medium", "High"];
const USER_FIELDS = "name email profileImageUrl";

// Fields that admins and managers can edit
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

  if (!canAccessTask(task, req.user)) {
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

// GET /api/tasks?status=Pending
const getTasks = async (req, res) => {
  const scope = taskScopeFor(req.user);
  const { status } = req.query;
  const filter = STATUSES.includes(status) ? { ...scope, status } : scope;

  const [tasks, total, summary] = await Promise.all([
    Task.find(filter).populate("assignedTo", USER_FIELDS).sort({ createdAt: -1 }),
    Task.countDocuments(scope),
    countBy(scope, "status", STATUSES),
  ]);

  res.json({ tasks, summary: { All: total, ...summary } });
};

// GET /api/tasks/dashboard  (admin or manager)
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

// POST /api/tasks  (admin or manager)
const createTask = async (req, res) => {
  const task = new Task({ ...pickFields(req.body), createdBy: req.user._id });
  syncProgress(task);
  await task.save();

  res.status(201).json({ message: "Task created successfully", task });
};

// PUT /api/tasks/:id  (admin or manager)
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

  // A member may mark existing checklist items only; editing checklist content
  // is reserved for admins and managers. Use saved identifiers and text.
  if (!canManageTasks(req.user.role)) {
    const current = task.todoChecklist;
    const valid = todoChecklist.length === current.length && todoChecklist.every((entry, i) =>
      entry && String(entry._id) === String(current[i]._id) &&
      entry.text === current[i].text && typeof entry.completed === "boolean"
    );
    if (!valid) return res.status(403).json({ message: "Members may only change checklist completion" });
    current.forEach((entry, i) => { entry.completed = todoChecklist[i].completed; });
  } else {
    task.todoChecklist = todoChecklist;
  }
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
