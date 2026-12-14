import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, AlertCircle, Info, TriangleAlert, RefreshCw } from 'lucide-react'
import Input from '../../components/ui/Input'
import Textarea from '../../components/ui/Textarea'
import Button from '../../components/ui/Button'
import QuestionPicker from '../../components/question/QuestionPicker'
import useFetch from '../../hooks/useFetch'
import { examApi } from '../../api/examApi'
import { loadExamWithQuestions } from '../../api/examDetails'
import { getErrorMessage } from '../../api/axios'
import { fromServerInstant, toServerInstant } from '../../utils/format'

const EMPTY = { title: '', description: '', durationMinutes: '', totalMarks: '', startTime: '', endTime: '' }

function validate(form, selected) {
  const e = {}
  const title = form.title.trim()
  if (!title) e.title = 'Title is required'
  else if (title.length > 150) e.title = 'Title must be 150 characters or fewer'

  if (form.description.length > 1000) e.description = 'Description must be 1000 characters or fewer'

  const dur = Number(form.durationMinutes)
  if (form.durationMinutes === '') e.durationMinutes = 'Duration is required'
  else if (!Number.isInteger(dur) || dur < 1 || dur > 600) e.durationMinutes = 'Enter a whole number from 1 to 600'

  const marks = Number(form.totalMarks)
  if (form.totalMarks === '') e.totalMarks = 'Total marks is required'
  else if (!Number.isInteger(marks) || marks < 1) e.totalMarks = 'Enter a whole number of 1 or more'

  if (!form.startTime) e.startTime = 'Start time is required'
  if (!form.endTime) e.endTime = 'End time is required'
  else if (form.startTime && new Date(form.startTime) >= new Date(form.endTime)) {
    e.endTime = 'End time must be after the start time'
  }

  if (selected.length === 0) e.questions = 'Select at least one question'
  else if (selected.length > 200) e.questions = 'An exam can have at most 200 questions'
  return e
}

export default function ExamFormPage() {
  const { examId } = useParams()
  const isEdit = Boolean(examId)
  const navigate = useNavigate()

  const { data, loading, error, refetch } = useFetch(
    () => (isEdit ? loadExamWithQuestions(examId) : Promise.resolve(null)),
    [examId]
  )

  const [form, setForm] = useState(EMPTY)
  const [selected, setSelected] = useState([])
  const [missingCount, setMissingCount] = useState(0)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)
  const populated = useRef(false)

  // Edit mode: fill the form once the exam has loaded.
  useEffect(() => {
    if (!data || populated.current) return
    populated.current = true
    const { exam, questions } = data
    setForm({
      title: exam.title ?? '',
      description: exam.description ?? '',
      durationMinutes: String(exam.durationMinutes ?? ''),
      totalMarks: String(exam.totalMarks ?? ''),
      startTime: fromServerInstant(exam.startTime),
      endTime: fromServerInstant(exam.endTime),
    })
    setSelected(questions.filter((q) => !q.missing))
    setMissingCount(questions.filter((q) => q.missing).length)
  }, [data])

  const onChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
    if (serverError) setServerError('')
  }

  const onQuestionsChange = (next) => {
    setSelected(next)
    if (errors.questions) setErrors((er) => ({ ...er, questions: '' }))
  }

  // Soft hints (never block saving).
  const hints = useMemo(() => {
    const out = []
    const marks = Number(form.totalMarks)
    if (selected.length > 0 && Number.isInteger(marks) && marks >= 1) {
      if (marks < selected.length) {
        out.push({
          warn: true,
          text: `Total marks (${marks}) is lower than the number of questions (${selected.length}), so some questions will be worth 0 marks.`,
        })
      } else {
        out.push({
          text: `Marks are split across the ${selected.length} questions: about ${(marks / selected.length).toFixed(2)} each (whole numbers, extra marks go to the first questions).`,
        })
      }
    }
    const dur = Number(form.durationMinutes)
    if (form.startTime && form.endTime && dur >= 1) {
      const windowMin = (new Date(form.endTime) - new Date(form.startTime)) / 60000
      if (windowMin > 0 && windowMin < dur) {
        out.push({
          warn: true,
          text: `The exam window (${Math.round(windowMin)} min) is shorter than the duration (${dur} min). Students are cut off when the window closes.`,
        })
      }
    }
    return out
  }, [form, selected])

  const submit = async (e) => {
    e.preventDefault()
    const found = validate(form, selected)
    setErrors(found)
    if (Object.keys(found).length) return

    setSaving(true)
    setServerError('')
    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      durationMinutes: Number(form.durationMinutes),
      totalMarks: Number(form.totalMarks),
      startTime: toServerInstant(form.startTime),
      endTime: toServerInstant(form.endTime),
      questionIds: selected.map((q) => q.id),
    }
    try {
      if (isEdit) await examApi.update(examId, body)
      else await examApi.create(body)
      navigate('/teacher/exams', {
        state: { notice: isEdit ? 'Exam updated.' : 'Exam created as a draft. Publish it when you are ready.' },
      })
    } catch (err) {
      setServerError(
        err.response?.status === 409 && isEdit
          ? 'Only draft exams can be edited.'
          : getErrorMessage(err)
      )
      setSaving(false)
    }
  }

  const back = (
    <Link to="/teacher/exams" className="inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-white">
      <ArrowLeft className="h-4 w-4" /> Back to My Exams
    </Link>
  )

  if (isEdit && loading && !data) {
    return (
      <div>
        {back}
        <div className="mt-6 h-96 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    )
  }

  if (isEdit && error && !data) {
    return (
      <div>
        {back}
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-danger/30 bg-danger/5 px-6 py-14 text-center">
          <AlertCircle className="mb-3 h-9 w-9 text-danger" />
          <p className="font-semibold">Could not load this exam</p>
          <p className="mt-1 max-w-md text-sm text-muted">
            {error.response?.status === 403 ? 'You can only edit exams you own.' : getErrorMessage(error)}
          </p>
          <Button className="mt-5" variant="secondary" icon={RefreshCw} onClick={refetch}>
            Try again
          </Button>
        </div>
      </div>
    )
  }

  if (isEdit && data && data.exam.status !== 'DRAFT') {
    return (
      <div>
        {back}
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-warning/30 bg-warning/5 px-6 py-14 text-center">
          <TriangleAlert className="mb-3 h-9 w-9 text-warning" />
          <p className="font-semibold">This exam can no longer be edited</p>
          <p className="mt-1 max-w-md text-sm text-muted">Only draft exams can be changed. This one is {data.exam.status.toLowerCase()}.</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      {back}
      <h1 className="mt-4 text-2xl font-bold tracking-tight">{isEdit ? 'Edit exam' : 'Create exam'}</h1>
      <p className="mt-1 text-sm text-muted">
        {isEdit ? 'Update this draft exam.' : 'Exams start as drafts. Publish them from My Exams when ready.'}
      </p>

      <form onSubmit={submit} noValidate className="mt-6 space-y-6">
        {serverError && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="whitespace-pre-line">{serverError}</span>
          </div>
        )}

        {/* Details */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="mb-4 font-semibold">Exam details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input className="sm:col-span-2" label="Title" name="title" value={form.title} onChange={onChange} error={errors.title} placeholder="e.g. Java Fundamentals Midterm" />
            <Textarea
              className="sm:col-span-2"
              label="Description (optional)"
              name="description"
              rows={3}
              value={form.description}
              onChange={onChange}
              error={errors.description}
              hint={`${form.description.length}/1000`}
            />
            <Input label="Duration (minutes)" name="durationMinutes" type="number" min="1" max="600" value={form.durationMinutes} onChange={onChange} error={errors.durationMinutes} hint="1 to 600" />
            <Input label="Total marks" name="totalMarks" type="number" min="1" value={form.totalMarks} onChange={onChange} error={errors.totalMarks} />
            <Input label="Opens at" name="startTime" type="datetime-local" value={form.startTime} onChange={onChange} error={errors.startTime} hint="Your local time" />
            <Input label="Closes at" name="endTime" type="datetime-local" value={form.endTime} onChange={onChange} error={errors.endTime} hint="Your local time" />
          </div>

          {hints.length > 0 && (
            <ul className="mt-4 space-y-2">
              {hints.map((h) => (
                <li
                  key={h.text}
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                    h.warn ? 'border-warning/40 bg-warning/10 text-warning' : 'border-border bg-bg/50 text-muted'
                  }`}
                >
                  {h.warn ? <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                  {h.text}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Questions */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Questions</h2>
            <div className="flex gap-4 text-xs">
              <Link to="/teacher/questions" className="text-primary hover:underline">Question bank</Link>
              <Link to="/teacher/ai" className="text-accent hover:underline">AI generator</Link>
            </div>
          </div>

          {missingCount > 0 && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs text-warning">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              {missingCount} question{missingCount === 1 ? '' : 's'} on this exam no longer exist and were removed from the selection.
            </div>
          )}

          <QuestionPicker selected={selected} onChange={onQuestionsChange} />
          {errors.questions && <p className="mt-3 text-sm text-danger">{errors.questions}</p>}
        </section>

        <div className="flex justify-end gap-3">
          <Link to="/teacher/exams">
            <Button variant="secondary" disabled={saving}>Cancel</Button>
          </Link>
          <Button type="submit" icon={Save} loading={saving}>
            {isEdit ? 'Save changes' : 'Create exam'}
          </Button>
        </div>
      </form>
    </div>
  )
}
