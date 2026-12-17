import { html, useState } from './vendor/preact.mjs'
import type { Preferences, Catalog, Entity, Issue, Draft } from './protocol'
import { priority, priorities, button, avatar, short, icon, status, name, sortRows, label } from './ui'
type Props = {
  rows: Issue[]
  prefs: Preferences
  cat: Catalog
  open: (key: string) => void
  quick: (i: Issue) => void
  create: (d: Draft) => void
  move: (i: Issue, s: Entity) => void
  star: (i: Issue) => void
  focus: number
  setFocus: (v: number) => void
}
export function Issues({ rows, prefs: p, cat, open, quick, create, move, star, focus, setFocus }: Props) {
  const [closed, fold] = useState<string[]>([])
  const [drag, dragging] = useState('')
  const fields = p.fields || []
  const visible = (k: string) => fields.includes(k)
  const groups = new Map<string, Issue[]>()
  const statusGroup = p.group === 'Status'
  const states = cat.states
    .slice()
    .sort(
      (a, b) =>
        ['started', 'unstarted', 'triage', 'backlog', 'completed', 'canceled', 'duplicate'].indexOf(a.type || '') -
        ['started', 'unstarted', 'triage', 'backlog', 'completed', 'canceled', 'duplicate'].indexOf(b.type || '')
    )
  if (statusGroup) for (const e of states) groups.set(e.name, [])
  if (p.group === 'Priority') for (const s of priorities.slice(1).concat(priorities[0])) groups.set(s, [])
  for (const i of sortRows(rows, p.sort || 'Priority', !!p.reverse)) {
    const k = statusGroup
      ? i.state.name
      : p.group === 'Assignee'
        ? name(i.assignee)
        : p.group === 'Priority'
          ? priorities[i.priority]
          : p.group === 'Project'
            ? i.project?.name || 'No project'
            : 'Issues'
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(i)
  }
  let n = -1
  function item(i: Issue) {
    const idx = ++n
    const fav = p.favorites?.includes(i.identifier)
    return html`<div
      key=${i.id}
      onContextMenu=${(e: MouseEvent) => {
        e.preventDefault()
        quick(i)
      }}
      class=${'issue ' + (focus === idx ? 'focused' : '')}
      draggable=${!!p.board && statusGroup}
      onDragStart=${(e: DragEvent) => {
        dragging(i.id)
        e.dataTransfer?.setData('text/plain', i.identifier)
      }}
      onDragEnd=${() => dragging('')}
    >
      <button
        class="entry"
        data-idx=${idx}
        data-id=${i.identifier}
        onClick=${() => {
          setFocus(idx)
          open(i.identifier)
        }}
        title=${i.title}
      >
        <span class="line"
          >${visible('Priority') ? priority(i.priority) : null}${visible('ID') ? html`<small>${i.identifier}</small>` : null}${visible('Status') ? status(i.state) : null}<strong
            >${i.title}</strong
          ></span
        >
        <span class="meta">
          ${visible('Labels') ? i.labels?.map(label) : null}
          ${visible('Project') && i.project ? html`<span class="chip">${icon('box', 11)}${i.project.name}</span>` : null}
          ${visible('Cycle') && i.cycle ? html`<span class="chip">${icon('rotate-ccw', 11)}${i.cycle.name || 'Cycle'}</span>` : null}
          ${visible('Estimate') && i.estimate != null ? html`<small>${i.estimate} pts</small>` : null}
          ${visible('Due date') && i.dueDate ? html`<small>${icon('calendar-days', 11)} ${short(i.dueDate)}</small>` : null}
          ${visible('Created') ? html`<small>${short(i.createdAt)}</small>` : null}
          ${visible('Updated') ? html`<small>${short(i.updatedAt)}</small>` : null}
          ${visible('Assignee') ? avatar(i.assignee) : null}
        </span>
      </button>
      ${button('star', (fav ? 'Unfavorite ' : 'Favorite ') + i.identifier, () => star(i), 'fav ' + (fav ? 'gold' : ''))}
    </div>`
  }
  return html`<div class=${p.board ? 'board' : 'list'}>
    ${[...groups].map(([k, items]) => {
      const state = statusGroup ? states.find((e) => e.name === k) || items[0]?.state : null
      if (!items.length && !p.empty && !p.board) return null
      const hide = closed.includes(k)
      const preset: Draft = state
        ? { state: state.id }
        : p.group === 'Priority'
          ? { priority: ['none', 'urgent', 'high', 'medium', 'low'][priorities.indexOf(k)] }
          : p.group === 'Project'
            ? { project: items[0]?.project?.id || 'null' }
            : p.group === 'Assignee'
              ? { assignee: items[0]?.assignee?.id || 'null' }
              : {}
      return html`<div
        class="group"
        key=${k}
        onDragOver=${(e: DragEvent) => {
          if (state && drag) {
            e.preventDefault()
            ;(e.currentTarget as HTMLElement).classList.add('target')
          }
        }}
        onDragLeave=${(e: DragEvent) => (e.currentTarget as HTMLElement).classList.remove('target')}
        onDrop=${(e: DragEvent) => {
          e.preventDefault()
          ;(e.currentTarget as HTMLElement).classList.remove('target')
          const i = rows.find((i) => i.id === drag)
          dragging('')
          if (i && state && i.state.name !== state.name) move(i, state)
        }}
      >
        <div class="grouphead">
          <button
            class="grow"
            aria-expanded=${!hide}
            onClick=${() => fold(hide ? closed.filter((s) => s !== k) : [...closed, k])}
          >
            ${icon(hide ? 'chevron-right' : 'chevron-down', 13)}${state ? status(state) : p.group === 'Priority' ? priority(priorities.indexOf(k)) : null}<b
              >${k}</b
            ><small>${items.length}</small></button
          >${button('plus', 'New issue in ' + k, () => create(preset))}
        </div>
        ${!hide ? items.map(item) : null}
        ${p.board && !hide ? html`<button class="item add" onClick=${() => create(preset)}>${icon('plus')} New issue</button>` : null}
      </div>`
    })}
  </div>`
}
