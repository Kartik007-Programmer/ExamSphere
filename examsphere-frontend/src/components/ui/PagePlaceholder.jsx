import { Construction } from 'lucide-react'

/** Temporary stand-in. Each usage in App.jsx gets replaced by a real page in a later step. */
export default function PagePlaceholder({ title, step }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-20 text-center">
      <Construction className="mb-4 h-10 w-10 text-warning" />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-muted">Coming in Step {step}.</p>
    </div>
  )
}
