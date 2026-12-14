import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Sparkles, Pencil, Trash2, CheckCircle2, AlertCircle, RefreshCw, FileX2 } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Pagination from '../../components/ui/Pagination'
import QuestionFormModal from '../../components/question/QuestionFormModal'
import useFetch from '../../hooks/useFetch'
import useAuth from '../../hooks/useAuth'
import { questionApi } from '../../api/questionApi'
import { getErrorMessage } from '../../api/axios'
import { ROLES } from '../../utils/constants'

const DIFFICULTY_TONE = { EASY: 'success', MEDIUM: 'warning', HARD: 'danger' }
const KEYS = ['A', 'B', 'C', 'D']
const PAGE_SIZE = 10

export default function QuestionBankPage() {
  const { user, role } = useAuth()
  const [page, setPage] = useState(0)
  const { data, loading, error, refetch } = useFetch(() => questionApi.list(page, PAGE_SIZE), [page])

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [dialogError, setDialogError] = useState('')
  const [notice, setNotice] = useState('')

  const canManage = (q) => role === ROLES.ADMIN || q.createdById === user.userId

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (q) => {
    setEditing(q)
    setFormOpen(true)
  }

  const onSaved = () => {
    setNotice(editing ? 'Question updated.' : 'Question created.')
    refetch()
  }

  const confirmDelete = async () => {
    setBusy(true)
    setDialogError('')
    try {
      await questionApi.remove(deleting.id)
      setDeleting(null)
      setNotice('Question deleted.')
      if (data.content.length === 1 && page > 0) setPage(page - 1)
      else refetch()
    } catch (err) {
      setDialogError(
        err.response?.status === 403 ? 'You can only delete questions you created.' : getErrorMessage(err)
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Question Bank</h1>
          <p className="mt-1 text-sm text-muted">All questions available for exams. You can edit or delete your own.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/teacher/ai">
            <Button variant="secondary" icon={Sparkles}>AI Generator</Button>
          </Link>
          <Button icon={Plus} onClick={openCreate}>New question</Button>
        </div>
      </div>

      {notice && (
        <div role="status" className="mt-5 flex items-center justify-between gap-2.5 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
          <span className="flex items-center gap-2.5"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</span>
          <button onClick={() => setNotice('')} className="text-xs underline">Dismiss</button>
        </div>
      )}

      <div className="mt-6">
        {loading && !data ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
            ))}
          </div>
        ) : error && !data ? (
          <div className="flex flex-col items-center rounded-2xl border border-danger/30 bg-danger/5 px-6 py-14 text-center">
            <AlertCircle className="mb-3 h-9 w-9 text-danger" />
            <p className="font-semibold">Could not load questions</p>
            <p className="mt-1 max-w-md text-sm text-muted">{getErrorMessage(error)}</p>
            <Button className="mt-5" variant="secondary" icon={RefreshCw} onClick={refetch}>Try again</Button>
          </div>
        ) : data.content.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
            <FileX2 className="mb-3 h-10 w-10 text-muted" />
            <p className="font-semibold">No questions yet</p>
            <p className="mt-1 text-sm text-muted">Create one manually or let the AI draft a set for you.</p>
            <Button className="mt-5" icon={Plus} onClick={openCreate}>New question</Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {data.content.map((q) => (
              <li key={q.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="font-medium leading-relaxed">{q.questionText}</p>
                  <div className="flex shrink-0 gap-2">
                    <Badge tone="primary">{q.topic}</Badge>
                    <Badge tone={DIFFICULTY_TONE[q.difficulty] ?? 'neutral'}>{q.difficulty}</Badge>
                  </div>
                </div>

                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {KEYS.map((k) => {
                    const correct = q.correctOption === k
                    return (
                      <li
                        key={k}
                        className={`flex items-start gap-3 rounded-xl border px-3.5 py-2 text-sm ${
                          correct ? 'border-success/50 bg-success/10 text-success' : 'border-border bg-bg/50 text-slate-300'
                        }`}
                      >
                        <span className="font-bold">{k}.</span>
                        <span className="flex-1">{q[`option${k}`]}</span>
                        {correct && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                      </li>
                    )
                  })}
                </ul>

                {canManage(q) && (
                  <div className="mt-4 flex gap-2 border-t border-border pt-4">
                    <Button size="sm" variant="secondary" icon={Pencil} onClick={() => openEdit(q)}>Edit</Button>
                    <Button size="sm" variant="danger" icon={Trash2} onClick={() => { setDialogError(''); setDeleting(q) }}>Delete</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <Pagination
          page={page}
          totalPages={data?.totalPages}
          totalElements={data?.totalElements}
          onPageChange={setPage}
          disabled={loading}
        />
      </div>

      <QuestionFormModal open={formOpen} initial={editing} onClose={() => setFormOpen(false)} onSaved={onSaved} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this question?"
        message={
          deleting
            ? `"${deleting.questionText.slice(0, 120)}${deleting.questionText.length > 120 ? '...' : ''}"\n\nThis cannot be undone. Exams that already include it may no longer be able to load it.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        loading={busy}
        error={dialogError}
        onConfirm={confirmDelete}
        onCancel={() => !busy && setDeleting(null)}
      />
    </div>
  )
}
