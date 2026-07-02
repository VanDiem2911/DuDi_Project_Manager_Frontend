import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  headers: {
    "Content-Type": "application/json"
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pm_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function formatApiError(error) {
  const message = error.response?.data?.message || error.message || "Có lỗi xảy ra";
  const errors = error.response?.data?.errors;

  if (Array.isArray(errors) && errors.length > 0) {
    return `${message}: ${errors.join(", ")}`;
  }

  return message;
}

export function unwrap(response) {
  if (response.data?.success === false) {
    throw new Error(formatApiError({ response }));
  }

  return response.data?.data;
}

export function unwrapList(response) {
  const data = unwrap(response);
  return Array.isArray(data) ? data : [];
}
