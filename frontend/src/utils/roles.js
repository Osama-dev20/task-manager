export const ROLES = Object.freeze({ ADMIN: "admin", MANAGER: "manager", MEMBER: "member" });
export const canManageTasks = role => role === ROLES.ADMIN || role === ROLES.MANAGER;
export const canManageAccounts = role => role === ROLES.ADMIN;
export const roleBase = role => role === ROLES.ADMIN ? "/admin" : role === ROLES.MANAGER ? "/manager" : "/user";
export const roleLabel = role => ({ admin: "Admin", manager: "Manager", member: "Member" }[role] || "Member");
