import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, RotateCcw, Trophy, RefreshCw, AlertCircle, Search, FileX2 } from 'lucide-react'
import ExamCard from '../../components/exam/ExamCard'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import useFetch from '../../hooks/useFetch'
import useAuth from '../../hooks/useAuth'
import { examApi } from '../../api/examApi'
import { getErrorMessage } from '../../api/axios'
import { attemptStorage } from '../../utils/attemptStorage'
import { formatDuration } from '../../utils/format'

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'TODO', label: 'To do' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'DONE', label: 'Completed' },
]

const STATE_BADGE = {
  TODO: <Badge tone="neutral">Not started</Badge>,
  IN_PROGRESS: <Badge tone="warning">In progress</Badge>,
  DONE: <Badge tone="success">Completed</Badge>,
}

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-border bg-card p-5">
      <div className="h-5 w-2/3 rounded bg-white/10" />
      <div className="mt-3 h-4 w-full rounded bg-white/5" />
      <div className="mt-6 grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 rounded-xl bg-white/5" />
        ))}
      </div>
      <div className="mt-3 h-14 rounded-xl bg-white/5" />
      <div className="mt-5 h-9 w-1/2 rounded-xl bg-white/10" />
    </div>
  )
}

export default function StudentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data, loading, error, refetch } = useFetch(() => examApi.getPublished(), [])

  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [startTarget, setStartTarget] = useState(null)

  // Local attempt records, keyed by examId.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const records = useMemo(() => {
    const map = {}
    attemptStorage.getAll(user.userId).forEach((r) => {
      map[r.examId] = r
    })
    return map
  }, [user.userId, data])

  const stateOf = (exam) => {
    const rec = records[exam.id]
    if (!rec) return 'TODO'
    return rec.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'DONE'
  }

  const exams = useMemo(
    () => [...(data ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [data]
  )

  const counts = useMemo(() => {
    const c = { ALL: exams.length, TODO: 0, IN_PROGRESS: 0, DONE: 0 }
    exams.forEach((e) => {
      c[stateOf(e)] += 1
    })
    return c
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exams, records])

  const visible = exams.filter(
    (e) =>
      (filter === 'ALL' || stateOf(e) === filter) &&
      e.title.toLowerCase().includes(search.trim().toLowerCase())
  )

  const renderActions = (exam) => {
    const rec = records[exam.id]
    const state = stateOf(exam)

    if (state === 'DONE') {
      return (
        <Button size="sm" variant="secondary" icon={Trophy} onClick={() => navigate(`/student/results/${rec.attemptId}`)}>
          View Result
        </Button>
      )
    }
    if (state === 'IN_PROGRESS') {
      const timeUp = Date.now() >= rec.deadlineMs
      return (
        <Button size="sm" icon={RotateCcw} onClick={() => navigate(`/student/exams/${exam.id}/take`)}>
          {timeUp ? 'Finish & see result' : 'Resume Exam'}
        </Button>
      )
    }
    return (
      <Button size="sm" icon={Play} onClick={() => setStartTarget(exam)}>
        Start Exam
      </Button>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Available Exams</h1>
          <p className="mt-1 text-sm text-muted">Exams published for you. Each exam can be attempted once.</p>
        </div>
        <Button variant="secondary" icon={RefreshCw} onClick={refetch} disabled={loading}>
          Refresh
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                filter === key
                  ? 'bg-primary/15 text-primary ring-1 ring-inset ring-primary/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              {label}
              <span className="ml-2 text-xs opacity-70">{counts[key]}</span>
            </button>
          ))}
        </div>
        <Input
          icon={Search}
          placeholder="Search exams..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-64"
        />
      </div>

      <div className="mt-6">
        {loading && !data ? (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : error && !data ? (
          <div className="flex flex-col items-center rounded-2xl border border-danger/30 bg-danger/5 px-6 py-14 text-center">
            <AlertCircle className="mb-3 h-9 w-9 text-danger" />
            <p className="font-semibold">Could not load exams</p>
            <p className="mt-1 max-w-md text-sm text-muted">{getErrorMessage(error)}</p>
            <Button className="mt-5" variant="secondary" icon={RefreshCw} onClick={refetch}>
              Try again
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
            <FileX2 className="mb-3 h-10 w-10 text-muted" />
            <p className="font-semibold">{exams.length === 0 ? 'No exams published yet' : 'No exams match'}</p>
            <p className="mt-1 text-sm text-muted">
              {exams.length === 0 ? 'Check back later.' : 'Try another filter or search term.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {visible.map((exam) => (
              <ExamCard key={exam.id} exam={exam} badge={STATE_BADGE[stateOf(exam)]} actions={renderActions(exam)} />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(startTarget)}
        title="Start this exam?"
        message={
          startTarget
            ? `${startTarget.title}\n\nYou have ${formatDuration(startTarget.durationMinutes)} to finish ${startTarget.questionIds?.length ?? 0} question(s). The timer starts immediately and keeps running even if you close the tab. You can only attempt this exam once.`
            : ''
        }
        confirmLabel="Start now"
        cancelLabel="Not yet"
        onConfirm={() => {
          const id = startTarget.id
          setStartTarget(null)
          navigate(`/student/exams/${id}/take`)
        }}
        onCancel={() => setStartTarget(null)}
      />
    </div>
  )
}
