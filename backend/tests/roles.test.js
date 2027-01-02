const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const http = require("node:http");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Task = require("../models/Task");
const users = require("../controllers/userController");
const tasks = require("../controllers/taskController");
const reports = require("../controllers/reportController");
const { canAccessTask, taskScopeFor } = require("../utils/roles");

function response() {
  return { code: 200, body: null, status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; } };
}

test("all three roles validate; unsupported roles fail", async () => {
  for (const role of ["admin", "manager", "member"]) {
    await new User({ name: "Example", email: "example@test.dev", password: "testing123", role }).validate();
  }
  await assert.rejects(new User({ name: "Example", email: "example@test.dev", password: "testing123", role: "owner" }).validate(), err => Boolean(err.errors.role));
});

test("task visibility: manager/admin see every task; member only assigned tasks", () => {
  const task = { assignedTo: ["member1"] };
  assert.equal(canAccessTask(task, { role: "manager", _id: "other" }), true);
  assert.equal(canAccessTask(task, { role: "admin", _id: "other" }), true);
  assert.equal(canAccessTask(task, { role: "member", _id: "member1" }), true);
  assert.equal(canAccessTask(task, { role: "member", _id: "other" }), false);
  assert.deepEqual(taskScopeFor({ role: "manager", _id: "manager1" }), {});
  assert.deepEqual(taskScopeFor({ role: "member", _id: "member1" }), { assignedTo: "member1" });
});

test("actual role change handler validates role and never targets administrators", async (t) => {
  let calls = 0;
  const stub = t.mock.method(User, "findOneAndUpdate", (filter, update, options) => {
    calls++;
    assert.deepEqual(filter.role.$in, ["manager", "member"]);
    assert.equal(options.runValidators, true);
    return { select: async fields => {
      assert.equal(fields.includes("password"), false);
      return filter._id === "admin-other" ? null : { _id: filter._id, role: update.$set.role };
    } };
  });
  const admin = { _id: "admin1", role: "admin" };
  for (const role of ["manager", "member"]) {
    const res = response();
    await users.updateUserRole({ user: admin, params: { id: "member1" }, body: { role } }, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.user.role, role);
  }
  const invalid = response();
  await users.updateUserRole({ user: admin, params: { id: "member1" }, body: { role: "admin" } }, invalid);
  assert.equal(invalid.code, 400);
  const self = response();
  await users.updateUserRole({ user: admin, params: { id: "admin1" }, body: { role: "member" } }, self);
  assert.equal(self.code, 403);
  const otherAdmin = response();
  await users.updateUserRole({ user: admin, params: { id: "admin-other" }, body: { role: "manager" } }, otherAdmin);
  assert.equal(otherAdmin.code, 404);
  assert.equal(calls, 3);
  stub.mock.restore();
});

test("member can toggle existing checklist; cannot rewrite it or access another task", async (t) => {
  const saved = {
    assignedTo: ["member1"],
    todoChecklist: [{ _id: "todo1", text: "Original text", completed: false }],
    async save() {},
    async populate() {},
  };
  t.mock.method(Task, "findById", async () => saved);
  const req = { user: { role: "member", _id: "member1" }, params: { id: "task1" },
    body: { todoChecklist: [{ _id: "todo1", text: "Altered text", completed: true }] } };
  let res = response();
  await tasks.updateChecklist(req, res);
  assert.equal(res.code, 403);
  assert.equal(saved.todoChecklist[0].text, "Original text");
  req.body.todoChecklist[0].text = "Original text";
  res = response();
  await tasks.updateChecklist(req, res);
  assert.equal(res.code, 200);
  assert.equal(saved.progress, 100);
  assert.equal(saved.status, "Completed");
  req.user._id = "unassigned";
  res = response();
  await tasks.updateChecklist(req, res);
  assert.equal(res.code, 403);
  req.user = { _id: "manager1", role: "manager" };
  req.body.todoChecklist[0].text = "Manager update";
  res = response();
  await tasks.updateChecklist(req, res);
  assert.equal(res.code, 200);
  assert.equal(saved.todoChecklist[0].text, "Manager update");
});

// Run the real Express router/middleware with fake DB records and stubbed business handlers.
// No database connection, production token, or external service is used.
test("Express routes enforce the permission matrix and use current DB role", async (t) => {
  const oldSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "local-test-only-not-a-production-secret";
  const accounts = { a: { _id: "a", role: "admin" }, m: { _id: "m", role: "manager" }, u: { _id: "u", role: "member" } };
  t.mock.method(User, "findById", async id => accounts[id] || null);
  const stub = (req, res) => res.status(200).json({ role: req.user.role });
  for (const group of [tasks, users, reports]) {
    for (const key of Object.keys(group)) t.mock.method(group, key, stub);
  }
  const app = express();
  app.use(express.json());
  app.use("/api/tasks", require("../routes/taskRoutes"));
  app.use("/api/users", require("../routes/userRoutes"));
  app.use("/api/reports", require("../routes/reportRoutes"));
  const server = await new Promise((resolve, reject) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
    s.on("error", reject);
  });
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (oldSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = oldSecret;
  });
  const tokens = Object.fromEntries(Object.keys(accounts).map(id => [id, jwt.sign({ id }, process.env.JWT_SECRET)]));
  const check = (method, path, id) => new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: server.address().port, path, method,
      headers: id ? { Authorization: `Bearer ${tokens[id]}` } : {}, agent: false }, res => {
      res.resume(); res.on("end", () => resolve(res.statusCode));
    });
    req.on("error", reject);
    req.setTimeout(3000, () => req.destroy(new Error("HTTP timeout")));
    req.end();
  });
  const routes = [
    ["GET", "/api/tasks/dashboard", [200, 200, 403]],
    ["GET", "/api/tasks", [200, 200, 200]],
    ["POST", "/api/tasks", [200, 200, 403]],
    ["PUT", "/api/tasks/example", [200, 200, 403]],
    ["DELETE", "/api/tasks/example", [200, 403, 403]],
    ["GET", "/api/users", [200, 200, 403]],
    ["GET", "/api/users/example", [200, 403, 403]],
    ["PUT", "/api/users/example/role", [200, 403, 403]],
    ["DELETE", "/api/users/example", [200, 403, 403]],
    ["GET", "/api/reports/tasks", [200, 200, 403]],
    ["GET", "/api/reports/users", [200, 403, 403]]
  ];
  for (const [method, path, statuses] of routes) {
    for (const [i, role] of ["a", "m", "u"].entries()) {
      assert.equal(await check(method, path, role), statuses[i], `${role}: ${method} ${path}`);
    }
    assert.equal(await check(method, path, null), 401, `Anonymous: ${method} ${path}`);
  }
  accounts.m.role = "member";
  // Same JWT loses management rights immediately, because protect reloads the user.
  assert.equal(await check("POST", "/api/tasks", "m"), 403);
  accounts.m.role = "manager";
  assert.equal(await check("POST", "/api/tasks", "m"), 200);
});
