const ExcelJS = require("exceljs");
const Task = require("../models/Task");
const User = require("../models/User");
const { TEAM_ROLES } = require("../utils/roles");

const sendExcel = async (res, filename, columns, rows) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Report");
  sheet.columns = columns.map(([header, key]) => ({ header, key, width: 25 }));
  sheet.getRow(1).font = { bold: true };
  sheet.addRows(rows);

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.attachment(filename);
  await workbook.xlsx.write(res);
  res.end();
};

// GET /api/reports/tasks (admin or manager)
const exportTasks = async (req, res) => {
  const tasks = await Task.find().populate("assignedTo", "name");

  await sendExcel(
    res,
    "tasks-report.xlsx",
    [
      ["Title", "title"],
      ["Priority", "priority"],
      ["Status", "status"],
      ["Progress %", "progress"],
      ["Due Date", "dueDate"],
      ["Assigned To", "assignedTo"],
    ],
    tasks.map((task) => ({
      title: task.title,
      priority: task.priority,
      status: task.status,
      progress: task.progress,
      dueDate: task.dueDate.toISOString().slice(0, 10),
      assignedTo: task.assignedTo.map((user) => user.name).join(", "),
    }))
  );
};

// GET /api/reports/users  (admin)
const exportUsers = async (req, res) => {
  const [users, tasks] = await Promise.all([
    User.find({ role: { $in: TEAM_ROLES } }).select("name email role"),
    Task.find().select("assignedTo status"),
  ]);

  const rows = users.map((user) => {
    const own = tasks.filter((t) => t.assignedTo.some((id) => id.equals(user._id)));
    const count = (status) => own.filter((t) => t.status === status).length;

    return {
      name: user.name,
      email: user.email,
      role: user.role,
      total: own.length,
      pending: count("Pending"),
      inProgress: count("In Progress"),
      completed: count("Completed"),
    };
  });

  await sendExcel(
    res,
    "users-report.xlsx",
    [
      ["Name", "name"],
      ["Email", "email"],
      ["Role", "role"],
      ["Total Tasks", "total"],
      ["Pending", "pending"],
      ["In Progress", "inProgress"],
      ["Completed", "completed"],
    ],
    rows
  );
};

module.exports = { exportTasks, exportUsers };
