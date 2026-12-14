import axios from "axios"
import { STORAGE_KEYS, UNAUTHORIZED_EVENT } from "../utils/constants"

const api = axios.create({
  // Empty in dev -> relative URLs -> Vite proxy forwards /api to the gateway.
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "",
  headers: { "Content-Type": "application/json" },
  timeout: 30000, // AI generation can be slow; individual calls may override this
})

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// A wrong password on login also returns 401, which must NOT count as "session expired".
const PUBLIC_AUTH_PATHS = ["/api/auth/login", "/api/auth/register"]

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url ?? ""
    const isPublicAuthCall = PUBLIC_AUTH_PATHS.some((p) => url.includes(p))

    if (status === 401 && !isPublicAuthCall) {
      localStorage.removeItem(STORAGE_KEYS.TOKEN)
      localStorage.removeItem(STORAGE_KEYS.USER)
      // AuthContext listens for this, resets state, and ProtectedRoute redirects to /login.
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(error)
  }
)

/**
 * Turns any Axios error into a readable string.
 * Handles Spring ProblemDetail ({ title, detail, errors }), Spring default
 * error bodies ({ message, error }), and network failures.
 */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback
  if (error.code === "ERR_NETWORK") return "Cannot reach the server. Is the API Gateway running?"
  if (error.code === "ECONNABORTED") return "The request timed out. Please try again."

  const data = error.response?.data
  if (data && typeof data === "object") {
    if (Array.isArray(data.errors) && data.errors.length) return data.errors.join("\n")
    if (data.detail) return data.detail
    if (data.message) return data.message
    if (data.error && data.status) return `${data.status} ${data.error}`
  }

  switch (error.response?.status) {
    case 401: return "Invalid credentials or your session has expired."
    case 403: return "You do not have permission to do that."
    case 404: return "Not found."
    case 409: return "This action conflicts with the current state."
    default: return fallback
  }
}

export default api