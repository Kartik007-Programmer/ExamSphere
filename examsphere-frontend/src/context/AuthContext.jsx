import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { authApi } from "../api/authApi"
import { STORAGE_KEYS, UNAUTHORIZED_EVENT } from "../utils/constants"

export const AuthContext = createContext(null)

/** Reads the `exp` claim (ms since epoch) from a JWT, or null if unreadable. */
function getTokenExpiryMs(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const json = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "=")))
    return typeof json.exp === "number" ? json.exp * 1000 : null
  } catch {
    return null
  }
}

function clearStorage() {
  localStorage.removeItem(STORAGE_KEYS.TOKEN)
  localStorage.removeItem(STORAGE_KEYS.USER)
}

/** Restore the session synchronously so protected routes do not flash /login on refresh. */
function loadSession() {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
    const user = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || "null")
    if (!token || !user) return { token: null, user: null }

    const expiry = getTokenExpiryMs(token)
    if (expiry && expiry <= Date.now()) {
      clearStorage()
      return { token: null, user: null }
    }
    return { token, user }
  } catch {
    clearStorage()
    return { token: null, user: null }
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession)

  const saveSession = useCallback((auth) => {
    const user = {
      userId: auth.userId,
      fullName: auth.fullName,
      email: auth.email,
      role: auth.role,
    }
    localStorage.setItem(STORAGE_KEYS.TOKEN, auth.accessToken)
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))
    setSession({ token: auth.accessToken, user })
    return user
  }, [])

  const login = useCallback(
    async (email, password) => saveSession(await authApi.login({ email, password })),
    [saveSession]
  )

  // The backend returns a token on register, so the user is signed in immediately.
  const register = useCallback(
    async (fullName, email, password) =>
      saveSession(await authApi.register({ fullName, email, password })),
    [saveSession]
  )

  const logout = useCallback(() => {
    clearStorage()
    setSession({ token: null, user: null })
  }, [])

  // Axios interceptor got a 401 -> storage is already cleared; sync React state.
  useEffect(() => {
    const onUnauthorized = () => setSession({ token: null, user: null })
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [])

  // Auto-logout when the JWT really expires (uses the token own `exp` claim).
  useEffect(() => {
    if (!session.token) return
    const expiry = getTokenExpiryMs(session.token)
    if (!expiry) return
    const delay = expiry - Date.now()
    if (delay <= 0) {
      logout()
      return
    }
    const id = setTimeout(logout, Math.min(delay, 2 ** 31 - 1))
    return () => clearTimeout(id)
  }, [session.token, logout])

  const value = useMemo(
    () => ({
      user: session.user,
      token: session.token,
      role: session.user?.role ?? null,
      isAuthenticated: Boolean(session.token && session.user),
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}