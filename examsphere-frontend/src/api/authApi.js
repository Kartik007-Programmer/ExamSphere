import api from "./axios"

export const authApi = {
  // body: { fullName, email, password }  (password: 12-72 chars). Registers as STUDENT.
  register: (body) => api.post("/api/auth/register", body).then((r) => r.data),

  // body: { email, password } -> { userId, fullName, email, role, accessToken, tokenType, expiresInSeconds }
  login: (body) => api.post("/api/auth/login", body).then((r) => r.data),

  // -> { userId, email, role }
  me: () => api.get("/api/auth/me").then((r) => r.data),
}