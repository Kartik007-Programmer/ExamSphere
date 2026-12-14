import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardCheck, ChevronRight, Info } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import useAuth from '../../hooks/useAuth'
import { attemptStorage } from '../../utils/attemptStorage'
import { formatDateTime } from '../../utils/format'

const STATUS = {
  IN_PROGRESS: { tone: 'warning', label: 'In progress' },
  SUBMITTED: { tone: 'success', label: 'Submitted' },
  AUTO_SUBMITTED: { tone: 'accent', label: 'Auto-submitted' },
}

export default function MyResultsPage() {
  const { user } = useAuth()

  const records = useMemo(
    () => attemptStorage.getAll(user.userId).sort((a, b) => (b.clientStartedAt ?? 0) - (a.clientStartedAt ?? 0)),
    [user.userId]
  )

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">My Results</h1>
      <p className="mt-1 text-sm text-muted">Your exam attempts and scores.</p>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-border bg-card/60 px-4 py-3 text-xs text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        This list only includes attempts made in this browser. Clearing your browser data removes it, but your results
        stay safe on the server.
      </div>

      {records.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
          <ClipboardCheck className="mb-3 h-10 w-10 text-muted" />
          <p className="font-semibold">No attempts yet</p>
          <p className="mt-1 text-sm text-muted">Start an exam and your results will show up here.</p>
          <Link to="/student/exams" className="mt-4 text-sm font-semibold text-primary hover:underline">
            Browse exams
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {records.map((r) => {
            const inProgress = r.status === 'IN_PROGRESS'
            const meta = STATUS[r.status] ?? { tone: 'neutral', label: r.status }
            return (
              <li key={r.attemptId}>
                <Link
                  to={inProgress ? `/student/exams/${r.examId}/take` : `/student/results/${r.attemptId}`}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-4 transition hover:border-primary/40 sm:p-5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{r.examTitle ?? `Exam #${r.examId}`}</p>
                    <p className="mt-1 text-xs text-muted">
                      {r.clientStartedAt ? `Attempted ${formatDateTime(new Date(r.clientStartedAt).toISOString())}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    {r.result ? (
                      <div className="text-right">
                        <p className="font-bold">
                          {r.result.obtainedMarks}
                          <span className="text-muted">/{r.result.totalMarks}</span>
                        </p>
                        <p className="text-xs text-muted">{Math.round((r.result.percentage ?? 0) * 10) / 10}%</p>
                      </div>
                    ) : (
                      <span className="text-xs text-muted">{inProgress ? 'Tap to resume' : 'View result'}</span>
                    )}
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <ChevronRight className="h-4 w-4 text-muted" />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
