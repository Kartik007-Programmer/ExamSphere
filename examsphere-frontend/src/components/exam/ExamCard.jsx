import { Clock, Award, HelpCircle, CalendarClock } from 'lucide-react'
import StatusBadge from './StatusBadge'
import { formatExamTime, formatDuration } from '../../utils/format'

function Meta({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border bg-bg/50 px-3 py-2">
      <Icon className="h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
        <p className="truncate text-sm font-semibold">{value}</p>
      </div>
    </div>
  )
}

/**
 * Shared exam card (teacher + student dashboards).
 * `actions` is a slot for the footer buttons; `badge` overrides the default status badge.
 */
export default function ExamCard({ exam, actions, badge, showStatus = true }) {
  const questionCount = exam.questionIds?.length ?? 0

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-primary/10">
      {/* Title + status */}
      <header className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 text-lg font-semibold leading-snug">{exam.title}</h3>
        {badge ?? (showStatus && <StatusBadge status={exam.status} />)}
      </header>

      <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted">
        {exam.description || 'No description provided.'}
      </p>

      {/* Metadata */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Meta icon={Clock} label="Duration" value={formatDuration(exam.durationMinutes)} />
        <Meta icon={Award} label="Marks" value={exam.totalMarks} />
        <Meta icon={HelpCircle} label="Questions" value={questionCount} />
      </div>

      {/* Schedule */}
      <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-border bg-bg/50 px-3 py-2.5 text-xs">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <div className="space-y-0.5">
          <p>
            <span className="text-muted">Opens: </span>
            <span className="font-medium">{formatExamTime(exam.startTime)}</span>
          </p>
          <p>
            <span className="text-muted">Closes: </span>
            <span className="font-medium">{formatExamTime(exam.endTime)}</span>
          </p>
        </div>
      </div>

      {/* Actions */}
      {actions && (
        <footer className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {actions}
        </footer>
      )}
    </article>
  )
}