// Centralized workspace authorization policy.
const ROLES = Object.freeze({ ADMIN: "admin", MANAGER: "manager", MEMBER: "member" });
const TEAM_ROLES = Object.freeze([ROLES.MANAGER, ROLES.MEMBER]);
const canManageTasks = (role) => role === ROLES.ADMIN || role === ROLES.MANAGER;
const isAssigned = (task, userId) =>
  (task.assignedTo || []).some((id) => String(id?._id || id) === String(userId));
const canAccessTask = (task, user) => canManageTasks(user.role) || isAssigned(task, user._id);
const taskScopeFor = (user) => canManageTasks(user.role) ? {} : { assignedTo: user._id };

module.exports = { ROLES, TEAM_ROLES, canManageTasks, isAssigned, canAccessTask, taskScopeFor };
