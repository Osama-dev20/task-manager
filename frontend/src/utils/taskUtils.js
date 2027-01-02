import { roleBase } from "./roles";
export const STATUSES = ["Pending", "In Progress", "Completed"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUS_COLORS = { Pending: "#8054de", "In Progress": "#1597be", Completed: "#24a86a" };
export const PRIORITY_COLORS = { Low: "#24a86a", Medium: "#f0a22e", High: "#e45269" };
export const slug = (value) => String(value || "").toLowerCase().replace(/\s+/g, "-");
export const formatDate = (value) => value ? new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value)) : "—";
export const dateKey = (value) => value ? new Date(value).toISOString().slice(0, 10) : "";
export const todayKey = () => dateKey(new Date());
export const getId = (user) => typeof user === "string" ? user : user?._id;
export const taskUrl = (role, id) => `${roleBase(role)}/tasks/${id}`;
export const safeLink = (value) => {
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : null; }
  catch { return null; }
};
export const initial = (name) => (name || "User").trim().split(/\s+/).slice(0, 2).map(n => n[0]).join("").toUpperCase();
export function readPreferences(userId) {
  try { return { theme: "light", density: "comfortable", alerts: true, ...JSON.parse(localStorage.getItem(`task-manager-preferences-${userId}`) || "{}") }; }
  catch { return { theme: "light", density: "comfortable", alerts: true }; }
}
