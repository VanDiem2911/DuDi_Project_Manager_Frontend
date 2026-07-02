import { api, unwrap } from "./client";

export const authApi = {
  login: (payload) => api.post("/auth/login", payload).then(unwrap)
};
