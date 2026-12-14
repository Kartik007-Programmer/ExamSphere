import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import Modal from '../ui/Modal'
import Input from '../ui/Input'
import Textarea from '../ui/Textarea'
import Select from '../ui/Select'
import Button from '../ui/Button'
import { questionApi } from '../../api/questionApi'
import { getErrorMessage } from '../../api/axios'

const KEYS = ['A', 'B', 'C', 'D']
const DIFFICULTIES = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
]

function validate(f) {
  const e = {}
  if (!f.questionText.trim()) e.questionText = 'Question text is required'
  else if (f.questionText.length > 1000) e.questionText = 'Must be 1000 characters or fewer'
  KEYS.forEach((k) => {
    const v = f[`option${k}`]
    if (!v.trim()) e[`option${k}`] = 'Required'
    else if (v.length > 255) e[`option${k}`] = 'Must be 255 characters or fewer'
  })
  if (!f.correctOption) e.correctOption = 'Pick the correct answer'
  if (!f.topic.trim()) e.topic = 'Topic is required'
  else if (f.topic.length > 100) e.topic = 'Must be 100 characters or fewer'
  return e
}

function Body({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    questionText: initial?.questionText ?? '',
    optionA: initial?.optionA ?? '',
    optionB: initial?.optionB ?? '',
    optionC: initial?.optionC ?? '',
    optionD: initial?.optionD ?? '',
    correctOption: initial?.correctOption ?? '',
    topic: initial?.topic ?? '',
    difficulty: initial?.difficulty ?? 'MEDIUM',
  })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }
  const onChange = (e) => set(e.target.name, e.target.value)

  const submit = async (e) => {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return

    setSaving(true)
    setServerError('')
    const body = {
      ...form,
      questionText: form.questionText.trim(),
      optionA: form.optionA.trim(),
      optionB: form.optionB.trim(),
      optionC: form.optionC.trim(),
      optionD: form.optionD.trim(),
      topic: form.topic.trim(),
    }
    try {
      const saved = initial ? await questionApi.update(initial.id, body) : await questionApi.create(body)
      onSaved(saved)
      onClose()
    } catch (err) {
      setServerError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {serverError && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="whitespace-pre-line">{serverError}</span>
        </div>
      )}

      <Textarea
        label="Question"
        name="questionText"
        rows={3}
        value={form.questionText}
        onChange={onChange}
        error={errors.questionText}
        hint={`${form.questionText.length}/1000`}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {KEYS.map((k) => (
          <Input
            key={k}
            label={`Option ${k}`}
            name={`option${k}`}
            value={form[`option${k}`]}
            onChange={onChange}
            error={errors[`option${k}`]}
          />
        ))}
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-300">Correct answer</p>
        <div className="flex gap-2">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => set('correctOption', k)}
              className={`h-10 w-12 rounded-xl border text-sm font-bold transition ${
                form.correctOption === k
                  ? 'border-success bg-success/15 text-success'
                  : 'border-border bg-bg/60 text-slate-300 hover:border-primary/50'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        {errors.correctOption && <p className="mt-1.5 text-xs text-danger">{errors.correctOption}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Topic" name="topic" value={form.topic} onChange={onChange} error={errors.topic} placeholder="e.g. Java Collections" />
        <Select label="Difficulty" name="difficulty" value={form.difficulty} onChange={onChange} options={DIFFICULTIES} />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {initial ? 'Save changes' : 'Create question'}
        </Button>
      </div>
    </form>
  )
}

// The body mounts only while open, so the form resets every time the modal opens.
export default function QuestionFormModal({ open, initial, onClose, onSaved }) {
  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit question' : 'New question'} size="lg">
      {open && <Body initial={initial} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  )
}
