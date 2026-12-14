import { SERVER_CLOCK_OFFSET_MINUTES } from './constants'

const OFFSET_MS = SERVER_CLOCK_OFFSET_MINUTES * 60 * 1000

function fmt(date) {
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

// Plain instants (real UTC), displayed in the viewer's local time zone.
export function formatDateTime(iso) {
  if (!iso) return '-'
  return fmt(new Date(iso))
}

// Exam startTime/endTime live in the backend's shifted clock frame: undo the shift before displaying.
export function formatExamTime(iso) {
  if (!iso) return '-'
  return fmt(new Date(new Date(iso).getTime() - OFFSET_MS))
}

// <input type="datetime-local"> value ("2026-12-01T10:00", local time) -> ISO instant for the backend.
export function toServerInstant(localValue) {
  const d = new Date(localValue)
  if (Number.isNaN(d.getTime())) return null
  return new Date(d.getTime() + OFFSET_MS).toISOString()
}

// Backend instant -> value for <input type="datetime-local"> (local time).
export function fromServerInstant(iso) {
  if (!iso) return ''
  const d = new Date(new Date(iso).getTime() - OFFSET_MS)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export function formatDuration(minutes) {
  if (minutes == null) return '-'
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h}h ${m}m` : `${h}h`
}