import { html } from './vendor/preact.mjs'
import { icons } from './vendor/icons'
import type { Entity, Issue } from './protocol'
export const priorities = ['No priority', 'Urgent', 'High', 'Medium', 'Low']
export const fields = [
  'Priority',
  'ID',
  'Status',
  'Labels',
  'Project',
  'Cycle',
  'Due date',
  'Created',
  'Updated',
  'Estimate',
  'Assignee'
]
export const icon = (name: string, size = 15) =>
  html`<svg
    width=${size}
    height=${size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.85"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    ${icons[name]?.map(([tag, props]) => html`<${tag} ...${props} />`)}
  </svg>`
export const button = (name: string, title: string, click: (e: MouseEvent) => void, cls = '') =>
  html`<button class=${cls} title=${title} aria-label=${title} onClick=${click}>${icon(name, 16)}</button>`
export function status(e: Entity) {
  const t = e?.type
  return html`<span title=${e?.name} class=${'status ' + t} style=${{ color: e?.color || 'var(--dim)' }}
    >${t === 'completed' ? icon('check', 10) : t === 'canceled' || t === 'duplicate' ? '×' : null}</span
  >`
}
export function priority(n: number) {
  return html`<span class=${'prio p' + n} title=${priorities[n]}
    >${n === 1 ? '!' : !n ? '···' : [1, 2, 3].map((v) => html`<i style=${{ height: 2 + v * 3 + 'px', opacity: v <= 5 - n ? 1 : 0.25 }} />`)}</span
  >`
}
export const avatar = (e?: Entity) =>
  html`<span title=${e?.displayName || e?.name || 'Unassigned'} class=${e ? 'avatar' : 'unassigned'}
    >${
      e
        ? (e.displayName || e.name || '?')
            .split(/\s+/)
            .map((x) => x.charAt(0))
            .join('')
            .slice(0, 2)
            .toUpperCase()
        : icon('user-round', 12)
    }</span
  >`
export const short = (d?: string) =>
  d
    ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : ''
export const dot = (e: Entity) => html`<i class="dot" style=${{ background: e.color || '#888' }} />`
export const label = (e: Entity) => html`<span class="chip">${dot(e)}${e.name}</span>`
export const val = (e: Event) => (e.currentTarget as HTMLInputElement).value
export const text = (s: unknown) => String(s instanceof Error ? s.message : s).slice(0, 350)
export const options = (items: Entity[]) =>
  items.map((e) => html`<option value=${e.id}>${e.displayName || e.name}</option>`)
export const empty = { states: [], members: [], projects: [], views: [], labels: [], warnings: [] }
export const external = (url: string) => {
  if (/^https:\/\//i.test(url)) void orca.shell?.openExternal(url)
}
export const cmd = (title: string, key: string, act: () => void, symbol: string) =>
  html`<button class="item" onClick=${act}>
    ${icon(symbol)}<span>${title}</span>${key ? html`<kbd>${key}</kbd>` : null}
  </button>`
export const uuid = () => {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  return [...bytes].map((n, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + n.toString(16).padStart(2, '0')).join('')
}
export const name = (e?: Entity) => e?.displayName || e?.name || 'Unassigned'
export function sortRows(rows: Issue[], order: string, reverse: boolean) {
  const collator = new Intl.Collator(undefined, { numeric: true })
  function key(i: Issue) {
    switch (order) {
      case 'Priority':
        return String(i.priority || 5)
      case 'Title':
        return i.title
      case 'Created':
        return i.createdAt
      case 'Due date':
        return i.dueDate || '9999'
      case 'Assignee':
        return name(i.assignee)
      default:
        return i.updatedAt
    }
  }
  return rows
    .slice()
    .sort(
      (a, b) =>
        collator.compare(key(a), key(b)) * (reverse ? -1 : 1) * (['Updated', 'Created'].includes(order) ? -1 : 1)
    )
}
