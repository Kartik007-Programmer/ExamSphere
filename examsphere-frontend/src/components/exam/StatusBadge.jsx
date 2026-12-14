import Badge from '../ui/Badge'

const STATUS_TONE = { DRAFT: 'warning', PUBLISHED: 'success', CANCELLED: 'danger' }
const STATUS_LABEL = { DRAFT: 'Draft', PUBLISHED: 'Published', CANCELLED: 'Cancelled' }

export default function StatusBadge({ status }) {
  return <Badge tone={STATUS_TONE[status] ?? 'neutral'}>{STATUS_LABEL[status] ?? status}</Badge>
}
