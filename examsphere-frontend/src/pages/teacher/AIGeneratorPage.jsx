import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Save, CheckCircle2, AlertCircle, Loader2, TriangleAlert, Library, FilePlus2 } from 'lucide-react'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import { aiApi } from '../../api/aiApi'
import { questionApi } from '../../api/questionApi'
import { getErrorMessage } from '../../api/axios'

const KEYS = ['A', 'B', 'C', 'D']
const DIFFICULTIES = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
]
const MAX_COUNT = 20

// Turns an AI item into the body /api/questions/multi expects, and lists anything the backend would reject.
function normalize(g, topic, difficulty) {
  const q = {
    questionText: (g.questionText ?? '').trim(),
    optionA: (g.optionA ?? '').trim(),
    optionB: (g.optionB ?? '').trim(),
    optionC: (g.optionC ?? '').trim(),
    optionD: (g.optionD ?? '').trim(),
    correctOption: (g.correctOption ?? '').trim().toUpperCase(),
    topic: (g.topic ?? '').trim() || topic,
    difficulty: ['EASY', 'MEDIUM', 'HARD'].includes((g.difficulty ?? '').toUpperCase())
      ? g.difficulty.toUpperCase()
      : difficulty,
  }
  const problems = []
  if (!q.questionText) problems.push('missing question text')
  else if (q.questionText.length > 1000) problems.push('question text over 1000 characters')
  KEYS.forEach((k) => {
    if (!q[`option${k}`]) problems.push(`option ${k} is empty`)
    else if (q[`option${k}`].length > 255) problems.push(`option ${k} over 255 characters`)
  })
  if (!KEYS.includes(q.correctOption)) problems.push('invalid correct option')
  if (q.topic.length > 100) problems.push('topic over 100 characters')
  return { q, problems }
}

export default function AIGeneratorPage() {
  const [form, setForm] = useState({ topic: '', count: '5', difficulty: 'MEDIUM' })
  const [errors, setErrors] = useState({})
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState('')

  const [items, setItems] = useState(null) // [{ q, problems, picked }]
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [savedCount, setSavedCount] = useState(null)

  const onChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }

  const generate = async (e) => {
    e.preventDefault()
    const found = {}
    const topic = form.topic.trim()
    const count = Number(form.count)
    if (!topic) found.topic = 'Enter a topic'
    else if (topic.length > 100) found.topic = 'Keep the topic to 100 characters or fewer'
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) found.count = `Enter a whole number from 1 to ${MAX_COUNT}`
    setErrors(found)
    if (Object.keys(found).length) return

    setGenerating(true)
    setGenError('')
    setItems(null)
    setSavedCount(null)
    setSaveError('')
    try {
      const res = await aiApi.generateQuestions({ topic, count, difficulty: form.difficulty })
      const list = (res.questions ?? []).map((g) => {
        const { q, problems } = normalize(g, topic, form.difficulty)
        return { q, problems, picked: problems.length === 0 }
      })
      if (list.length === 0) setGenError('The AI returned no questions. Try a more specific topic.')
      else setItems(list)
    } catch (err) {
      setGenError(getErrorMessage(err, 'The AI service could not generate questions. Please try again.'))
    } finally {
      setGenerating(false)
    }
  }

  const toggle = (i) =>
    setItems((list) => list.map((it, idx) => (idx === i && it.problems.length === 0 ? { ...it, picked: !it.picked } : it)))

  const pickAll = (value) =>
    setItems((list) => list.map((it) => (it.problems.length === 0 ? { ...it, picked: value } : it)))

  const pickedCount = items?.filter((it) => it.picked).length ?? 0

  const save = async () => {
    setSaving(true)
    setSaveError('')
    try {
      const saved = await questionApi.createMultiple(items.filter((it) => it.picked).map((it) => it.q))
      setSavedCount(saved.length)
      setItems(null)
    } catch (err) {
      setSaveError(getErrorMessage(err, 'Could not save the questions.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">AI Question Generator</h1>
      <p className="mt-1 text-sm text-muted">
        Generate multiple-choice questions, review them, and save the good ones to your question bank.
      </p>

      <form onSubmit={generate} noValidate className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_140px_180px]">
          <Input label="Topic" name="topic" value={form.topic} onChange={onChange} error={errors.topic} placeholder="e.g. Spring Boot dependency injection" disabled={generating} />
          <Input label="How many" name="count" type="number" min="1" max={MAX_COUNT} value={form.count} onChange={onChange} error={errors.count} disabled={generating} />
          <Select label="Difficulty" name="difficulty" value={form.difficulty} onChange={onChange} options={DIFFICULTIES} disabled={generating} />
        </div>
        <div className="mt-5 flex items-center gap-4">
          <Button type="submit" icon={Sparkles} loading={generating}>
            {generating ? 'Generating...' : 'Generate questions'}
          </Button>
          {generating && <span className="text-xs text-muted">This can take up to a minute.</span>}
        </div>
      </form>

      {genError && (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {genError}
        </div>
      )}

      {generating && (
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex h-28 animate-pulse items-center justify-center rounded-2xl border border-border bg-card">
              <Loader2 className="h-5 w-5 animate-spin text-muted" />
            </div>
          ))}
        </div>
      )}

      {savedCount != null && (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-success/30 bg-success/5 px-6 py-12 text-center">
          <CheckCircle2 className="mb-3 h-10 w-10 text-success" />
          <p className="text-lg font-semibold">
            Saved {savedCount} question{savedCount === 1 ? '' : 's'} to your question bank
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/teacher/questions"><Button variant="secondary" icon={Library}>Open question bank</Button></Link>
            <Link to="/teacher/exams/new"><Button icon={FilePlus2}>Create an exam</Button></Link>
          </div>
        </div>
      )}

      {items && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <span className="font-semibold text-slate-200">{pickedCount}</span> of {items.length} selected. Nothing is saved until you click Save.
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => pickAll(true)}>Select all</Button>
              <Button size="sm" variant="ghost" onClick={() => pickAll(false)}>Select none</Button>
            </div>
          </div>

          <ul className="mt-4 space-y-4">
            {items.map((it, i) => {
              const invalid = it.problems.length > 0
              return (
                <li
                  key={i}
                  className={`rounded-2xl border p-5 transition ${
                    invalid ? 'border-warning/40 bg-warning/5' : it.picked ? 'border-primary/60 bg-card' : 'border-border bg-card opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggle(i)}
                      disabled={invalid}
                      aria-label={it.picked ? 'Deselect question' : 'Select question'}
                      className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        it.picked ? 'border-primary bg-primary text-white' : 'border-slate-600'
                      } disabled:cursor-not-allowed`}
                    >
                      {it.picked && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-relaxed">
                        <span className="mr-2 text-primary">Q{i + 1}.</span>
                        {it.q.questionText || '(no question text)'}
                      </p>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {KEYS.map((k) => {
                          const correct = it.q.correctOption === k
                          return (
                            <li
                              key={k}
                              className={`flex items-start gap-3 rounded-xl border px-3.5 py-2 text-sm ${
                                correct ? 'border-success/50 bg-success/10 text-success' : 'border-border bg-bg/50 text-slate-300'
                              }`}
                            >
                              <span className="font-bold">{k}.</span>
                              <span className="flex-1">{it.q[`option${k}`]}</span>
                            </li>
                          )
                        })}
                      </ul>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge tone="primary">{it.q.topic}</Badge>
                        <Badge tone="neutral">{it.q.difficulty}</Badge>
                        {invalid && (
                          <span className="flex items-center gap-1.5 text-xs text-warning">
                            <TriangleAlert className="h-3.5 w-3.5" /> Can&apos;t be saved: {it.problems.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {saveError && (
            <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="whitespace-pre-line">{saveError}</span>
            </div>
          )}

          <div className="sticky bottom-4 mt-6 flex justify-end">
            <Button size="lg" icon={Save} loading={saving} disabled={pickedCount === 0} onClick={save} className="shadow-xl shadow-black/40">
              Save {pickedCount} question{pickedCount === 1 ? '' : 's'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
