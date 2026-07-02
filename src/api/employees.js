import { api, unwrap, unwrapList } from "./client";

export const employeeApi = {
  list: (params) => api.get("/employees", { params }).then(unwrapList),
  get: (id) => api.get(`/employees/${id}`).then(unwrap),
  create: (payload) => api.post("/employees", payload).then(unwrap),
  update: (id, payload) => api.put(`/employees/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/employees/${id}`).then(unwrap),
  importJson: (payload) => api.post("/employees/import", payload).then(unwrap),
  byTaskType: (taskType) => api.get("/employees/by-task-type", { params: { taskType } }).then(unwrap)
};
