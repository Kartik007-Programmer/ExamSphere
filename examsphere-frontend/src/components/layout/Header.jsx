import { Menu } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import { ROLES } from '../../utils/constants'

const ROLE_STYLES = {
  [ROLES.STUDENT]: 'bg-success/15 text-success',
  [ROLES.TEACHER]: 'bg-primary/15 text-primary',
  [ROLES.ADMIN]: 'bg-accent/15 text-accent',
}

function initials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || '?'
  )
}

export default function Header({ onMenuClick }) {
  const { user, role } = useAuth()
  const firstName = user?.fullName?.trim().split(/\s+/)[0]

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface/80 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-white lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <p className="text-xs text-muted">Welcome back</p>
          <p className="text-sm font-semibold leading-tight">{firstName}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ROLE_STYLES[role]}`}>
          {role}
        </span>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">
          {initials(user?.fullName)}
        </div>
      </div>
    </header>
  )
}
