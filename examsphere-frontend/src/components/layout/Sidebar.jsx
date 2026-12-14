import { NavLink } from 'react-router-dom'
import {
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  PlusCircle,
  Library,
  Sparkles,
  LogOut,
  X,
} from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import { ROLES } from '../../utils/constants'

const STUDENT_LINKS = [
  { to: '/student/exams', label: 'Available Exams', icon: BookOpen },
  { to: '/student/results', label: 'My Results', icon: ClipboardCheck },
]

const STAFF_LINKS = [
  // `end` stops "My Exams" from also highlighting on /teacher/exams/new
  { to: '/teacher/exams', label: 'My Exams', icon: BookOpen, end: true },
  { to: '/teacher/exams/new', label: 'Create Exam', icon: PlusCircle },
  { to: '/teacher/questions', label: 'Question Bank', icon: Library },
  { to: '/teacher/ai', label: 'AI Generator', icon: Sparkles },
]

export default function Sidebar({ open, onClose }) {
  const { user, role, logout } = useAuth()
  const links = role === ROLES.STUDENT ? STUDENT_LINKS : STAFF_LINKS

  return (
    <>
      {/* Mobile backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/30">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">ExamSphere</span>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role-based navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted">
            {role === ROLES.STUDENT ? 'Student' : role === ROLES.ADMIN ? 'Admin' : 'Teacher'}
          </p>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-primary/15 text-primary shadow-[inset_0_0_0_1px] shadow-primary/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div className="border-t border-border p-3">
          <div className="mb-2 px-3">
            <p className="truncate text-sm font-semibold">{user?.fullName}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-danger/10 hover:text-danger"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Log out
          </button>
        </div>
      </aside>
    </>
  )
}
