import { useMemo, useState } from 'react'
import { Check, ChevronUp, ChevronDown, X, AlertCircle, RefreshCw } from 'lucide-react'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import Pagination from '../ui/Pagination'
import useFetch from '../../hooks/useFetch'
import { questionApi } from '../../api/questionApi'
import { getErrorMessage } from '../../api/axios'

const DIFFICULTY_TONE = { EASY: 'success', MEDIUM: 'warning', HARD: 'danger' }
const PAGE_SIZE = 8

/**
 * Pick questions from the question bank. `selected` is an ordered array of full question objects
 * (order = order in the exam); `onChange` receives the new array.
 */
export default function QuestionPicker({ selected, onChange, max = 200 }) {
  const [page, setPage] = useState(0)
  const { data, loading, error, refetch } = useFetch(() => questionApi.list(page, PAGE_SIZE), [page])
  const selectedIds = useMemo(() => new Set(selected.map((q) => q.id)), [selected])

  const toggle = (q) => {
    if (selectedIds.has(q.id)) onChange(selected.filter((x) => x.id !== q.id))
    else if (selected.length < max) onChange([...selected, q])
  }

  const move = (index, delta) => {
    const next = [...selected]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Question bank */}
      <div>
        <h3 className="mb-3 text-sm font-semibold">Question bank</h3>

        {loading && !data ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl border border-border bg-bg/50" />
            ))}
          </div>
        ) : error && !data ? (
          <div className="flex flex-col items-center rounded-xl border border-danger/30 bg-danger/5 px-4 py-8 text-center">
            <AlertCircle className="mb-2 h-6 w-6 text-danger" />
            <p className="text-sm text-muted">{getErrorMessage(error)}</p>
            <Button className="mt-3" size="sm" variant="secondary" icon={RefreshCw} onClick={refetch}>
              Try again
            </Button>
          </div>
        ) : data.content.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
            No questions yet. Create some in the Question Bank or with the AI Generator.
          </p>
        ) : (
          <ul className="space-y-2">
            {data.content.map((q) => {
              const on = selectedIds.has(q.id)
              return (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => toggle(q)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                      on ? 'border-primary bg-primary/10' : 'border-border bg-bg/50 hover:border-primary/40'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        on ? 'border-primary bg-primary text-white' : 'border-slate-600'
                      }`}
                    >
                      {on && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm">{q.questionText}</span>
                      <span className="mt-1.5 flex flex-wrap gap-1.5">
                        <Badge tone="primary">{q.topic}</Badge>
                        <Badge tone={DIFFICULTY_TONE[q.difficulty] ?? 'neutral'}>{q.difficulty}</Badge>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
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

      {/* Selected, ordered */}
      <div>
        <h3 className="mb-3 text-sm font-semibold">
          Selected questions <span className="text-muted">({selected.length}/{max})</span>
        </h3>
        {selected.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
            Nothing selected yet. Tick questions on the left.
          </p>
        ) : (
          <ol className="space-y-2">
            {selected.map((q, i) => (
              <li key={q.id} className="flex items-start gap-2 rounded-xl border border-border bg-bg/50 p-3">
                <span className="mt-0.5 w-6 shrink-0 text-sm font-bold text-primary">{i + 1}.</span>
                <span className="line-clamp-2 min-w-0 flex-1 text-sm">{q.questionText}</span>
                <span className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="rounded p-1 text-muted hover:bg-white/10 hover:text-white disabled:opacity-30"
                    aria-label="Move up"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === selected.length - 1}
                    className="rounded p-1 text-muted hover:bg-white/10 hover:text-white disabled:opacity-30"
                    aria-label="Move down"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(q)}
                    className="rounded p-1 text-muted hover:bg-danger/10 hover:text-danger"
                    aria-label="Remove"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
