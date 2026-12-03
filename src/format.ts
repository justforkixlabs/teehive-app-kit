/**
 * Display helpers. Values from the API stay as they are; these only format them for people.
 */

const PREFIX = { salesorder: 'SO', estimate: 'EST', invoice: 'INV' } as const

/**
 * A document number for display: `formatTranid('salesorder', '1640257')` → "SO1640257".
 * A value that already has letters (its own prefix) is returned unchanged, and "—" when none
 * has been issued yet (null).
 */
export function formatTranid(type: keyof typeof PREFIX, tranid: string | null | undefined): string {
  if (!tranid) return '—'
  return /[a-z]/i.test(tranid) ? tranid : `${PREFIX[type]}${tranid}`
}

/** `2026-11-30` or `2026-11-30T14:05:00` → "Nov 30, 2026" (no time-zone shift: the API sends account time). */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return value
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** 1234.5 → "$1,234.50" */
export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}
