import api from "./axiosinstance";
import { API_PATHS as P } from "./apiPaths";

export const errorMessage = (err) => err?.response?.data?.message ||
  (err?.code === "ECONNABORTED" ? "The request timed out. Please try again." :
    err?.response ? "Something went wrong. Please try again." : "Cannot reach the server. Check that your backend is running.");

export async function uploadPhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024)
    throw new Error("Select a JPG, PNG or WEBP image up to 2 MB.");
  const form = new FormData();
  form.append("image", file);
  const { data } = await api.post(P.IMAGE.UPLOAD_IMAGE, form);
  return data.imageUrl;
}

export async function downloadReport(type) {
  const { data } = await api.get(type === "users" ? P.REPORTS.EXPORT_USERS : P.REPORTS.EXPORT_TASKS, { responseType: "blob" });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${type}-report.xlsx`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
