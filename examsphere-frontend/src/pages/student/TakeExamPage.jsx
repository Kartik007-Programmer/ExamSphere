import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CloudOff,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import QuestionNavigator from '../../components/exam/QuestionNavigator'
import useAuth from '../../hooks/useAuth'
import useCountdown from '../../hooks/useCountdown'
import { attemptApi } from '../../api/attemptApi'
import { getErrorMessage } from '../../api/axios'
import { attemptStorage, createRecord } from '../../utils/attemptStorage'

const OPTION_KEYS = ['A', 'B', 'C', 'D']

function formatClock(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export default function TakeExamPage() {
  const { examId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const userId = user.userId

  const [phase, setPhase] = useState('loading') // loading | error | active
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [attempt, setAttempt] = useState(null)
  const [current, setCurrent] = useState(0)
  const [saveState, setSaveState] = useState({}) // { [questionId]: 'saving' | 'error' }
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [forceSubmit, setForceSubmit] = useState(false)
  const [expired, setExpired] = useState(false)

  const attemptRef = useRef(null) // always holds the latest attempt record
  const startRef = useRef(null) // shared start promise (guards React StrictMode double effects)
  const finishedRef = useRef(false)
  const chainRef = useRef({}) // per-question save queue so rapid clicks are sent in order

  /* ---------- helpers ---------- */

  const update = useCallback(
    (fn) => {
      const next = fn(attemptRef.current)
      attemptRef.current = next
      attemptStorage.save(userId, next)
      setAttempt(next)
    },
    [userId]
  )

  const complete = useCallback(
    (result) => {
      if (finishedRef.current) return
      finishedRef.current = true
      const { attemptId } = attemptRef.current
      attemptStorage.patch(userId, examId, {
        status: result.status,
        dirty: [],
        result: {
          obtainedMarks: result.obtainedMarks,
          totalMarks: result.totalMarks,
          percentage: result.percentage,
        },
      })
      navigate(`/student/results/${attemptId}`, { replace: true })
    },
    [userId, examId, navigate]
  )

  // The server already closed this attempt (e.g. auto-submitted): fetch the final result instead.
  const finishFromServer = useCallback(async () => {
    const result = await attemptApi.getResult(attemptRef.current.attemptId)
    complete(result)
  }, [complete])

  /* ---------- start or resume ---------- */

  useEffect(() => {
    let cancelled = false
    const existing = attemptStorage.getByExam(userId, examId)

    if (existing) {
      if (existing.status !== 'IN_PROGRESS') {
        navigate(`/student/results/${existing.attemptId}`, { replace: true })
        return
      }
      attemptRef.current = existing
      setAttempt(existing)
      setPhase('active')
      return
    }

    if (!startRef.current) {
      startRef.current = attemptApi.start(examId).then((res) => {
        const record = createRecord(res)
        attemptStorage.save(userId, record)
        return record
      })
    }

    startRef.current
      .then((record) => {
        if (cancelled) return
        attemptRef.current = record
        setAttempt(record)
        setPhase('active')
      })
      .catch((err) => {
        if (cancelled) return
        const status = err.response?.status
        const serverMsg = err.response?.data?.message
        setLoadError(
          serverMsg ||
            (status === 409
              ? 'You cannot start this exam right now. It may be outside its scheduled window, or you have already attempted it.'
              : getErrorMessage(err, 'Could not start the exam.'))
        )
        setPhase('error')
      })

    return () => {
      cancelled = true
    }
  }, [examId, userId, navigate, reloadKey])

  const retryStart = () => {
    startRef.current = null
    setPhase('loading')
    setReloadKey((k) => k + 1)
  }

  /* ---------- saving answers ---------- */

  const putAnswer = useCallback(
    async (qid) => {
      const a = attemptRef.current
      const option = a.answers[qid]
      const res = await attemptApi.saveAnswer(a.attemptId, qid, option)
      if (res.autoSubmitted) {
        complete(res.data) // time had already run out on the server
        return
      }
      if (attemptRef.current.answers[qid] === option) {
        update((x) => ({ ...x, dirty: x.dirty.filter((id) => id !== qid) }))
      }
    },
    [complete, update]
  )

  const queueSave = useCallback(
    (qid) => {
      setSaveState((s) => ({ ...s, [qid]: 'saving' }))
      const prev = chainRef.current[qid] ?? Promise.resolve()
      const next = prev
        .then(() => putAnswer(qid))
        .then(() =>
          setSaveState((s) => {
            const copy = { ...s }
            delete copy[qid]
            return copy
          })
        )
        .catch((err) => {
          if (err.response?.status === 409) {
            finishFromServer().catch(() => {})
            return
          }
          setSaveState((s) => ({ ...s, [qid]: 'error' }))
        })
      chainRef.current[qid] = next
      return next
    },
    [putAnswer, finishFromServer]
  )

  const selectOption = (qid, option) => {
    if (submitting || finishedRef.current) return
    update((a) => ({
      ...a,
      answers: { ...a.answers, [qid]: option },
      dirty: a.dirty.includes(qid) ? a.dirty : [...a.dirty, qid],
    }))
    queueSave(qid)
  }

  // Re-sends every answer the server has not confirmed. Resolves true when nothing is left unsaved.
  const flushDirty = useCallback(async () => {
    const ids = [...attemptRef.current.dirty]
    await Promise.all(ids.map((id) => queueSave(id)))
    return attemptRef.current.dirty.length === 0
  }, [queueSave])

  // After a refresh or re-login, push any unsaved answers.
  useEffect(() => {
    if (phase === 'active' && attemptRef.current?.dirty.length) flushDirty().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  /* ---------- submitting ---------- */

  const doSubmit = useCallback(
    async (force = false) => {
      if (finishedRef.current) return
      setSubmitting(true)
      setSubmitError('')
      try {
        if (!force) {
          const allSaved = await flushDirty()
          if (finishedRef.current) return
          if (!allSaved) {
            setForceSubmit(true)
            setSubmitError(
              'Some answers could not be saved. Check your connection and retry, or submit anyway (unsaved answers will not be graded).'
            )
            setSubmitting(false)
            return
          }
        }
        const res = await attemptApi.submit(attemptRef.current.attemptId)
        complete(res)
      } catch (err) {
        if (err.response?.status === 409) {
          try {
            await finishFromServer()
            return
          } catch {
            /* fall through to the error message */
          }
        }
        setSubmitError(getErrorMessage(err))
        setSubmitting(false)
      }
    },
    [flushDirty, complete, finishFromServer]
  )

  const onExpire = useCallback(async () => {
    if (finishedRef.current) return
    setConfirmOpen(false)
    setExpired(true)
    try {
      await flushDirty() // best effort
    } catch {
      /* ignore */
    }
    await doSubmit(true)
  }, [flushDirty, doSubmit])

  const remaining = useCountdown(attempt?.deadlineMs, onExpire)

  // Warn before closing the tab mid-exam.
  useEffect(() => {
    if (phase !== 'active') return
    const handler = (e) => {
      if (finishedRef.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [phase])

  /* ---------- render ---------- */

  if (phase === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg text-muted">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm">Preparing your exam...</p>
      </div>
    )
  }

  if (phase === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-4">
        <div className="w-full max-w-md rounded-2xl border border-danger/30 bg-card p-8 text-center">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-danger" />
          <h1 className="text-lg font-semibold">Could not start the exam</h1>
          <p className="mt-2 text-sm text-muted">{loadError}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/student/exams">
              <Button variant="secondary" icon={ArrowLeft}>
                Back to exams
              </Button>
            </Link>
            <Button icon={RefreshCw} onClick={retryStart}>
              Try again
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const questions = attempt.questions
  const q = questions[current]
  const selected = attempt.answers[q.questionId]
  const answeredCount = questions.filter((x) => attempt.answers[x.questionId]).length
  const unanswered = questions.length - answeredCount
  const isLast = current === questions.length - 1
  const qSave = saveState[q.questionId]
  const timerTone =
    remaining <= 60
      ? 'border-danger/50 bg-danger/10 text-danger animate-pulse'
      : remaining <= 300
        ? 'border-warning/50 bg-warning/10 text-warning'
        : 'border-border bg-card text-slate-100'

  return (
    <div className="min-h-screen bg-bg">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold">{attempt.examTitle}</h1>
            <p className="text-xs text-muted">
              Question {current + 1} of {questions.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold tabular-nums ${timerTone}`}
              aria-label="Time remaining"
            >
              <Clock className="h-4 w-4" />
              {formatClock(remaining ?? 0)}
            </div>
            <Button icon={Send} onClick={() => setConfirmOpen(true)} disabled={submitting}>
              <span className="hidden sm:inline">Submit</span>
            </Button>
          </div>
        </div>
      </header>

      {expired && (
        <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
          <div className="flex items-center gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
            <Loader2 className="h-4 w-4 animate-spin" />
            Time is up. Submitting your exam...
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_300px]">
        {/* Question */}
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Question {current + 1}</p>
          <h2 className="mt-2 whitespace-pre-wrap text-lg font-medium leading-relaxed sm:text-xl">
            {q.questionText}
          </h2>

          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
            {OPTION_KEYS.map((key) => {
              const active = selected === key
              return (
                <button
                  key={key}
                  role="radio"
                  aria-checked={active}
                  disabled={submitting}
                  onClick={() => selectOption(q.questionId, key)}
                  className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition disabled:cursor-not-allowed ${
                    active
                      ? 'border-primary bg-primary/10 shadow-[0_0_0_1px] shadow-primary/40'
                      : 'border-border bg-bg/50 hover:border-primary/50 hover:bg-white/5'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                      active ? 'bg-primary text-white' : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {key}
                  </span>
                  <span className="text-sm sm:text-base">{q[`option${key}`]}</span>
                </button>
              )
            })}
          </div>

          {/* Save status */}
          <div className="mt-4 h-5 text-xs">
            {qSave === 'saving' && (
              <span className="flex items-center gap-1.5 text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...
              </span>
            )}
            {qSave === 'error' && (
              <span className="flex items-center gap-1.5 text-danger">
                <CloudOff className="h-3.5 w-3.5" /> Not saved.
                <button className="font-semibold underline" onClick={() => queueSave(q.questionId)}>
                  Retry
                </button>
              </span>
            )}
            {!qSave && selected && !attempt.dirty.includes(q.questionId) && (
              <span className="flex items-center gap-1.5 text-success">
                <CheckCircle2 className="h-3.5 w-3.5" /> Answer saved
              </span>
            )}
          </div>

          {/* Prev / Next */}
          <div className="mt-6 flex items-center justify-between border-t border-border pt-5">
            <Button
              variant="secondary"
              icon={ChevronLeft}
              disabled={current === 0}
              onClick={() => setCurrent((c) => c - 1)}
            >
              Previous
            </Button>
            {isLast ? (
              <Button variant="success" icon={Send} onClick={() => setConfirmOpen(true)} disabled={submitting}>
                Review &amp; submit
              </Button>
            ) : (
              <Button onClick={() => setCurrent((c) => c + 1)}>
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </section>

        {/* Navigator */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <QuestionNavigator
            questions={questions}
            answers={attempt.answers}
            current={current}
            onSelect={setCurrent}
          />
        </aside>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit your exam?"
        message={`You have answered ${answeredCount} of ${questions.length} questions.${
          unanswered > 0 ? ` ${unanswered} unanswered question${unanswered === 1 ? '' : 's'} will score zero.` : ''
        } Once submitted, you cannot change your answers.`}
        confirmLabel={forceSubmit ? 'Submit anyway' : 'Submit exam'}
        cancelLabel="Go back"
        variant="success"
        loading={submitting}
        error={submitError}
        onConfirm={() => doSubmit(forceSubmit)}
        onCancel={() => {
          setConfirmOpen(false)
          setSubmitError('')
        }}
      />
    </div>
  )
}
