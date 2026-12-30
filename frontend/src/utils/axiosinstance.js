import axios from "axios";
import { BASE_URL } from "./apiPaths";

const axiosInstance = axios.create({ baseURL: BASE_URL, timeout: 15000 });
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url;
    if (error.response?.status === 401 && url !== "/api/auth/login" && url !== "/api/auth/register") {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("session-expired"));
    }
    return Promise.reject(error);
  }
);
export default axiosInstance;
