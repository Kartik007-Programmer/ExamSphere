import { ChevronLeft, ChevronRight } from 'lucide-react'
import Button from './Button'

// `page` is 0-based (matches Spring's Page).
export default function Pagination({ page, totalPages, totalElements, onPageChange, disabled }) {
  if (!totalPages) return null
  return (
    <div className="mt-5 flex items-center justify-between gap-3 text-sm text-muted">
      <span>
        Page {page + 1} of {totalPages}
        {totalElements != null && <span className="ml-1">({totalElements} total)</span>}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={ChevronLeft}
          disabled={disabled || page === 0}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={disabled || page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
