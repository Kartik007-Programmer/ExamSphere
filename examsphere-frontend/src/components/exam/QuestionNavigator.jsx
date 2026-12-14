export default function QuestionNavigator({ questions, answers, current, onSelect }) {
  const answered = questions.filter((q) => answers[q.questionId]).length

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Questions</h3>
        <span className="text-xs text-muted">
          {answered}/{questions.length} answered
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
        {questions.map((q, i) => {
          const isCurrent = i === current
          const isAnswered = Boolean(answers[q.questionId])
          return (
            <button
              key={q.questionId}
              onClick={() => onSelect(i)}
              aria-label={`Question ${i + 1}${isAnswered ? ', answered' : ''}`}
              className={`aspect-square rounded-lg text-sm font-semibold transition ${
                isCurrent
                  ? 'bg-primary text-white ring-2 ring-primary/50 ring-offset-2 ring-offset-card'
                  : isAnswered
                    ? 'bg-success/20 text-success ring-1 ring-inset ring-success/40 hover:bg-success/30'
                    : 'bg-bg/60 text-slate-300 ring-1 ring-inset ring-border hover:bg-white/10'
              }`}
            >
              {i + 1}
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-sm bg-primary" /> Current
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-sm bg-success/60" /> Answered
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-2.5 rounded-sm bg-border" /> Not answered
        </span>
      </div>
    </div>
  )
}
