import { api, unwrap, unwrapList } from "./client";

export const taskApi = {
  list: (params) => api.get("/tasks", { params }).then(unwrapList),
  create: (payload) => api.post("/tasks", payload).then(unwrap),
  update: (id, payload) => api.put(`/tasks/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/tasks/${id}`).then(unwrap),
  updateStatus: (id, status) => api.patch(`/tasks/${id}/status`, { status }).then(unwrap)
};
