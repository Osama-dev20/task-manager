export const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

export const API_PATHS = {
  AUTH: {
    REGISTER: "/api/auth/register",
    LOGIN: "/api/auth/login",
    GET_PROFILE: "/api/auth/profile",
    UPDATE_PROFILE: "/api/auth/profile",
  },
  USERS: {
    GET_ALL_USERS: "/api/users",
    GET_USER_BY_ID: (id) => `/api/users/${id}`,
    DELETE_USER: (id) => `/api/users/${id}`,
    UPDATE_ROLE: (id) => `/api/users/${id}/role`,
  },
  TASKS: {
    GET_DASHBOARD_DATA: "/api/tasks/dashboard",
    GET_USER_DASHBOARD_DATA: "/api/tasks/user-dashboard",
    GET_ALL_TASKS: "/api/tasks",
    GET_TASK_BY_ID: (id) => `/api/tasks/${id}`,
    CREATE_TASK: "/api/tasks",
    UPDATE_TASK: (id) => `/api/tasks/${id}`,
    DELETE_TASK: (id) => `/api/tasks/${id}`,
    UPDATE_TASK_STATUS: (id) => `/api/tasks/${id}/status`,
    UPDATE_TODO_CHECKLIST: (id) => `/api/tasks/${id}/todo`,
  },
  REPORTS: { EXPORT_TASKS: "/api/reports/tasks", EXPORT_USERS: "/api/reports/users" },
  IMAGE: { UPLOAD_IMAGE: "/api/auth/upload-image" },
};
