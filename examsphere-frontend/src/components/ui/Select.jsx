import { useId } from 'react'

export default function Select({ label, error, hint, options, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <select
        id={id}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl border bg-bg/60 px-3.5 py-2.5 text-sm text-slate-100 transition [color-scheme:dark] focus:outline-none focus:ring-2 ${
          error
            ? 'border-danger/60 focus:ring-danger/30'
            : 'border-border focus:border-primary focus:ring-primary/30'
        }`}
        {...props}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1.5 text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>
      )}
    </div>
  )
}
