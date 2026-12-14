import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, AlertCircle, RefreshCw, Timer, RotateCcw, ClipboardCheck } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import useFetch from '../../hooks/useFetch'
import useAuth from '../../hooks/useAuth'
import { attemptApi } from '../../api/attemptApi'
import { getErrorMessage } from '../../api/axios'
import { attemptStorage } from '../../utils/attemptStorage'

function ScoreRing({ percentage }) {
  const pct = Math.max(0, Math.min(100, percentage ?? 0))
  const r = 70
  const circumference = 2 * Math.PI * r
  return (
    <div className="relative h-48 w-48">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="score-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r={r} fill="none" stroke="#243049" strokeWidth="12" />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="url(#score-ring)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold">{Math.round(pct * 10) / 10}%</span>
        <span className="text-xs text-muted">score</span>
      </div>
    </div>
  )
}

// startedAt/submittedAt use the server's shifted clock, so only their difference is meaningful.
function timeTaken(startedAt, submittedAt) {
  if (!startedAt || !submittedAt) return null
  const secs = Math.max(0, Math.round((new Date(submittedAt) - new Date(startedAt)) / 1000))
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

export default function ResultPage() {
  const { attemptId } = useParams()
  const { user } = useAuth()
  const { data, loading, error, refetch } = useFetch(() => attemptApi.getResult(attemptId), [attemptId])

  const record = attemptStorage.getByAttempt(user.userId, attemptId)

  // Keep the local record in sync with the server's final state.
  useEffect(() => {
    if (!data || !record) return
    attemptStorage.patch(user.userId, record.examId, {
      status: data.status,
      dirty: [],
      result: {
        obtainedMarks: data.obtainedMarks,
        totalMarks: data.totalMarks,
        percentage: data.percentage,
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const back = (
    <Link to="/student/exams" className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-white">
      <ArrowLeft className="h-4 w-4" /> Back to exams
    </Link>
  )

  if (loading && !data) {
    return (
      <div>
        {back}
        <div className="mx-auto mt-6 h-96 max-w-xl animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    )
  }

  if (error && !data) {
    const status = error.response?.status
    const stillRunning = status === 409
    return (
      <div>
        {back}
        <div className="mx-auto mt-6 flex max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <AlertCircle className={`mb-3 h-10 w-10 ${stillRunning ? 'text-warning' : 'text-danger'}`} />
          <p className="font-semibold">{stillRunning ? 'This exam is still in progress' : 'Could not load the result'}</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {stillRunning
              ? 'Your result will be available once you submit the exam.'
              : status === 404
                ? 'We could not find that attempt.'
                : status === 403
                  ? 'You can only view your own results.'
                  : getErrorMessage(error)}
          </p>
          <div className="mt-5 flex gap-3">
            {stillRunning && record && (
              <Link to={`/student/exams/${record.examId}/take`}>
                <Button icon={RotateCcw}>Resume exam</Button>
              </Link>
            )}
            {!stillRunning && status !== 404 && status !== 403 && (
              <Button variant="secondary" icon={RefreshCw} onClick={refetch}>
                Try again
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const auto = data.status === 'AUTO_SUBMITTED'
  const taken = timeTaken(data.startedAt, data.submittedAt)

  return (
    <div>
      {back}
      <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-xl shadow-black/20">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Exam result</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{record?.examTitle ?? `Exam #${data.examId}`}</h1>
        <div className="mt-3">
          <Badge tone={auto ? 'warning' : 'success'}>{auto ? 'Auto-submitted (time expired)' : 'Submitted'}</Badge>
        </div>

        <div className="mt-8 flex justify-center">
          <ScoreRing percentage={data.percentage} />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 text-left">
          <div className="rounded-xl border border-border bg-bg/50 p-4">
            <p className="text-xs text-muted">Marks obtained</p>
            <p className="mt-1 text-2xl font-bold text-success">{data.obtainedMarks}</p>
          </div>
          <div className="rounded-xl border border-border bg-bg/50 p-4">
            <p className="text-xs text-muted">Total marks</p>
            <p className="mt-1 text-2xl font-bold">{data.totalMarks}</p>
          </div>
        </div>

        {taken && (
          <p className="mt-5 flex items-center justify-center gap-2 text-sm text-muted">
            <Timer className="h-4 w-4" /> Time taken: {taken}
          </p>
        )}
        {auto && (
          <p className="mt-3 text-xs text-warning">
            Your time ran out, so the exam was submitted automatically with the answers saved up to that point.
          </p>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/student/exams">
            <Button variant="secondary">Back to exams</Button>
          </Link>
          <Link to="/student/results">
            <Button icon={ClipboardCheck}>All my results</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
