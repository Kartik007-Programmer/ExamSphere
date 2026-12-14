// Field rules mirror the backend DTO constraints (RegisterRequest / LoginRequest).
// Each returns an error string, or '' when valid.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const rules = {
  fullName: (v) => {
    const s = v.trim()
    if (!s) return 'Full name is required'
    if (s.length > 100) return 'Full name must be 100 characters or fewer'
    return ''
  },

  email: (v) => {
    const s = v.trim()
    if (!s) return 'Email is required'
    if (s.length > 255) return 'Email must be 255 characters or fewer'
    if (!EMAIL_RE.test(s)) return 'Enter a valid email address'
    return ''
  },

  // Login: only check presence, so a user with an older password is never blocked client-side.
  loginPassword: (v) => (v ? '' : 'Password is required'),

  // Register: backend requires 12-72 characters.
  newPassword: (v) => {
    if (!v) return 'Password is required'
    if (v.length < 12) return 'Password must be at least 12 characters'
    if (v.length > 72) return 'Password must be 72 characters or fewer'
    return ''
  },

  confirmPassword: (v, password) => {
    if (!v) return 'Please confirm your password'
    if (v !== password) return 'Passwords do not match'
    return ''
  },
}

/** Drops empty messages so `Object.keys(errors).length === 0` means "valid". */
export const compact = (errors) =>
  Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg))
