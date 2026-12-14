import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Plus,
  RefreshCw,
  Pencil,
  Send,
  Ban,
  ListChecks,
  AlertCircle,
  CheckCircle2,
  FileX2,
} from 'lucide-react'
import ExamCard from '../../components/exam/ExamCard'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import useFetch from '../../hooks/useFetch'
import { examApi } from '../../api/examApi'
import { getErrorMessage } from '../../api/axios'

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'DRAFT', label: 'Drafts' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'CANCELLED', label: 'Cancelled' },
]

const CONFIRM_COPY = {
  publish: {
    title: 'Publish this exam?',
    message:
      'Students will be able to see and attempt this exam during its scheduled window. Once published, the exam can no longer be edited.',
    confirmLabel: 'Publish',
    variant: 'success',
  },
  cancel: {
    title: 'Cancel this exam?',
    message:
      'The exam will be marked as cancelled and students will no longer be able to start it. This cannot be undone.',
    confirmLabel: 'Cancel exam',
    variant: 'danger',
  },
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

export default function TeacherDashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const { data, loading, error, refetch, setData } = useFetch(() => examApi.getMy(), [])

  const [filter, setFilter] = useState('ALL')
  const [confirm, setConfirm] = useState(null) // { type: 'publish' | 'cancel', exam }
  const [busy, setBusy] = useState(false)
  const [dialogError, setDialogError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  // Auto-dismiss the success notice.
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(id)
  }, [notice])

  const exams = useMemo(
    () => [...(data ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [data]
  )

  const counts = useMemo(() => {
    const c = { ALL: exams.length, DRAFT: 0, PUBLISHED: 0, CANCELLED: 0 }
    exams.forEach((e) => {
      c[e.status] = (c[e.status] ?? 0) + 1
    })
    return c
  }, [exams])

  const visible = filter === 'ALL' ? exams : exams.filter((e) => e.status === filter)

  const closeDialog = () => {
    if (busy) return
    setConfirm(null)
    setDialogError('')
  }

  const runConfirmed = async () => {
    const { type, exam } = confirm
    setBusy(true)
    setDialogError('')
    try {
      if (type === 'publish') {
        const updated = await examApi.publish(exam.id)
        setData((list) => list.map((e) => (e.id === exam.id ? updated : e)))
        setNotice(`"${exam.title}" is now published.`)
      } else {
        await examApi.cancel(exam.id) // 204, so update local state ourselves
        setData((list) => list.map((e) => (e.id === exam.id ? { ...e, status: 'CANCELLED' } : e)))
        setNotice(`"${exam.title}" was cancelled.`)
      }
      setConfirm(null)
    } catch (err) {
      setDialogError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const renderActions = (exam) => {
    const isDraft = exam.status === 'DRAFT'
    const isCancelled = exam.status === 'CANCELLED'
    return (
      <>
        {isDraft && (
          <Button size="sm" variant="success" icon={Send} onClick={() => setConfirm({ type: 'publish', exam })}>
            Publish
          </Button>
        )}
        {isDraft && (
          <Button
            size="sm"
            variant="secondary"
            icon={Pencil}
            onClick={() => navigate(`/teacher/exams/${exam.id}/edit`)}
          >
            Edit
          </Button>
        )}
        <Button
          size="sm"
          variant="secondary"
          icon={ListChecks}
          onClick={() => navigate(`/teacher/exams/${exam.id}/questions`)}
        >
          Questions
        </Button>
        {!isCancelled && (
          <Button
            size="sm"
            variant="danger"
            icon={Ban}
            className="ml-auto"
            onClick={() => setConfirm({ type: 'cancel', exam })}
          >
            Cancel
          </Button>
        )}
      </>
    )
  }

  return (
    <div>
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Exams</h1>
          <p className="mt-1 text-sm text-muted">Create, publish and manage the exams you own.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon={RefreshCw} onClick={refetch} disabled={loading}>
            Refresh
          </Button>
          <Link to="/teacher/exams/new">
            <Button icon={Plus}>Create Exam</Button>
          </Link>
        </div>
      </div>

      {/* Success notice */}
      {notice && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2.5 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Filter tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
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
            <span className="ml-2 text-xs opacity-70">{counts[key] ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Content states */}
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
            <p className="font-semibold">Could not load your exams</p>
            <p className="mt-1 max-w-md text-sm text-muted">{getErrorMessage(error)}</p>
            <Button className="mt-5" variant="secondary" icon={RefreshCw} onClick={refetch}>
              Try again
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
            <FileX2 className="mb-3 h-10 w-10 text-muted" />
            <p className="font-semibold">
              {exams.length === 0 ? 'No exams yet' : 'No exams match this filter'}
            </p>
            <p className="mt-1 text-sm text-muted">
              {exams.length === 0
                ? 'Create your first exam to get started.'
                : 'Try a different filter.'}
            </p>
            {exams.length === 0 && (
              <Link to="/teacher/exams/new" className="mt-5">
                <Button icon={Plus}>Create Exam</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {visible.map((exam) => (
              <ExamCard key={exam.id} exam={exam} actions={renderActions(exam)} />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        {...(confirm ? CONFIRM_COPY[confirm.type] : {})}
        message={
          confirm
            ? `${CONFIRM_COPY[confirm.type].message}\n\nExam: ${confirm.exam.title}`
            : ''
        }
        loading={busy}
        error={dialogError}
        onConfirm={runConfirmed}
        onCancel={closeDialog}
      />
    </div>
  )
}