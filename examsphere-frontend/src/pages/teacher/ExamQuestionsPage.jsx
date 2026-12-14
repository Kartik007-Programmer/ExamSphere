import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react'
import useFetch from '../../hooks/useFetch'
import { loadExamWithQuestions } from '../../api/examDetails'
import { getErrorMessage } from '../../api/axios'
import StatusBadge from '../../components/exam/StatusBadge'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'

const DIFFICULTY_TONE = { EASY: 'success', MEDIUM: 'warning', HARD: 'danger' }
const OPTION_KEYS = ['A', 'B', 'C', 'D']

export default function ExamQuestionsPage() {
  const { examId } = useParams()
  const { data, loading, error, refetch } = useFetch(() => loadExamWithQuestions(examId), [examId])

  return (
    <div>
      <Link
        to="/teacher/exams"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Exams
      </Link>

      {loading && !data && (
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
          ))}
        </div>
      )}

      {error && !data && (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-danger/30 bg-danger/5 px-6 py-14 text-center">
          <AlertCircle className="mb-3 h-9 w-9 text-danger" />
          <p className="font-semibold">Could not load this exam</p>
          <p className="mt-1 max-w-md text-sm text-muted">
            {error.response?.status === 403
              ? "You can only view questions of exams you own."
              : getErrorMessage(error)}
          </p>
          <Button className="mt-5" variant="secondary" icon={RefreshCw} onClick={refetch}>
            Try again
          </Button>
        </div>
      )}

      {data && (
        <>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">{data.exam.title}</h1>
                <StatusBadge status={data.exam.status} />
              </div>
              <p className="mt-1 text-sm text-muted">
                {data.questions.length} question{data.questions.length === 1 ? '' : 's'} · {data.exam.totalMarks} total marks
              </p>
            </div>
            {data.exam.status === 'DRAFT' && (
              <Link to={`/teacher/exams/${data.exam.id}/edit`}>
                <Button variant="secondary" icon={Pencil}>
                  Edit exam
                </Button>
              </Link>
            )}
          </div>

          <ol className="mt-6 space-y-4">
            {data.questions.map((q, index) => (
              <li key={q.id} className="rounded-2xl border border-border bg-card p-5">
                {q.missing ? (
                  <p className="text-sm text-muted">
                    <span className="font-semibold text-slate-300">Q{index + 1}.</span> Question #{q.id} could not be loaded
                    (it may have been deleted).
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="font-medium leading-relaxed">
                        <span className="mr-2 text-primary">Q{index + 1}.</span>
                        {q.questionText}
                      </p>
                      <div className="flex shrink-0 gap-2">
                        <Badge tone="primary">{q.topic}</Badge>
                        <Badge tone={DIFFICULTY_TONE[q.difficulty] ?? 'neutral'}>{q.difficulty}</Badge>
                      </div>
                    </div>

                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {OPTION_KEYS.map((key) => {
                        const correct = q.correctOption === key
                        return (
                          <li
                            key={key}
                            className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${
                              correct
                                ? 'border-success/50 bg-success/10 text-success'
                                : 'border-border bg-bg/50 text-slate-300'
                            }`}
                          >
                            <span className="font-bold">{key}.</span>
                            <span className="flex-1">{q[`option${key}`]}</span>
                            {correct && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}