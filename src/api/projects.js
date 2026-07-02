import { api, unwrap, unwrapList } from "./client";

export const projectApi = {
  list: (params) => api.get("/projects", { params }).then(unwrapList),
  get: (id) => api.get(`/projects/${id}`).then(unwrap),
  create: (payload) => api.post("/projects", payload).then(unwrap),
  update: (id, payload) => api.put(`/projects/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/projects/${id}`).then(unwrap),
  tasks: (id) => api.get(`/projects/${id}/tasks`).then(unwrapList),
  members: (id) => api.get(`/projects/${id}/members`).then(unwrapList),
  addMember: (id, payload) => api.post(`/projects/${id}/members`, payload).then(unwrap),
  updateMember: (id, employeeId, payload) => api.put(`/projects/${id}/members/${employeeId}`, payload).then(unwrap),
  removeMember: (id, employeeId, role, actor = {}) => {
    const params = new URLSearchParams();
    if (role) params.set("role", role);
    if (actor.actorRole) params.set("actorRole", actor.actorRole);
    if (actor.actorEmployeeId) params.set("actorEmployeeId", actor.actorEmployeeId);
    const query = params.toString();
    return api.delete(`/projects/${id}/members/${employeeId}${query ? `?${query}` : ""}`).then(unwrap);
  }
};
