import { html, useState } from './vendor/preact.mjs'
import type { Draft, Issue, Catalog, Mutation, Team } from './protocol'
import { icon, button, options, priorities, val, dot, uuid } from './ui'
export function draft(i?: Issue): Draft {
  return {
    title: i?.title || '',
    description: i?.description || '',
    state: i?.state.id || '',
    priority: ['none', 'urgent', 'high', 'medium', 'low'][i?.priority || 0],
    assignee: i?.assignee?.id || 'null',
    project: i?.project?.id || 'null',
    dueDate: i?.dueDate || 'null',
    estimate: i?.estimate == null ? 'null' : String(i.estimate),
    labels: (i?.labels || []).map((l) => l.id)
  }
}
export function Editor({
  team,
  cat,
  issue,
  preset,
  close,
  save,
  busy,
  error
}: {
  team: Team
  cat: Catalog
  issue?: Issue
  preset: Draft
  close: () => void
  save: (m: Mutation) => void
  busy: boolean
  error: string
}) {
  const before = draft(issue)
  const [d, set] = useState<Draft>({ ...before, ...preset })
  const [writeId] = useState(uuid())
  const [labels, show] = useState(false)
  const change = (delta: Draft) => set({ ...d, ...delta })
  const selected = d.labels || []
  const data = Object.fromEntries(
    Object.entries(d).filter(([key, v]) => JSON.stringify(v) !== JSON.stringify(before[key as keyof Draft]))
  ) as Draft
  const clearing = !!data.labels && !selected.length
  const valid = d.title?.trim() && Object.keys(data).length && (!clearing || Object.keys(data).length === 1)
  function submit(e: Event) {
    e.preventDefault()
    if (!valid || busy) return
    save({
      workspace: team.workspace.id,
      team: team.id,
      ...(issue ? { issue: issue.identifier } : {}),
      writeId,
      ...(clearing ? { remove: before.labels } : { data })
    })
  }
  return html`<form class="editor" onSubmit=${submit}>
    <header>
      ${icon('layers')}${team.key} ${icon('chevron-right', 12)}<b class="grow"
        >${issue ? 'Edit ' + issue.identifier : d.parent ? 'Sub-issue of ' + d.parent : 'New issue'}</b
      >
      <button type="button" disabled=${busy} onClick=${close} title="Close">${icon('x')}</button>
    </header>
    <input
      autofocus
      required
      class="title"
      aria-label="Issue title"
      placeholder="Issue title"
      value=${d.title}
      onInput=${(e: Event) => change({ title: val(e) })}
    />
    <textarea
      aria-label="Description"
      placeholder="Add description…"
      value=${d.description}
      onInput=${(e: Event) => change({ description: val(e) })}
      onKeyDown=${(e: KeyboardEvent) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e)
      }}
    />
    <div class="properties">
      <label
        >Status<select value=${d.state} onChange=${(e: Event) => change({ state: val(e) })}>
          ${!issue ? html`<option value="">Team default</option>` : null}${options(cat.states)}
        </select></label
      >
      <label
        >Priority<select value=${d.priority} onChange=${(e: Event) => change({ priority: val(e) })}>
          ${priorities.map((p, i) => html`<option value=${['none', 'urgent', 'high', 'medium', 'low'][i]}>${p}</option>`)}
        </select></label
      >
      <label
        >Assignee<select value=${d.assignee} onChange=${(e: Event) => change({ assignee: val(e) })}>
          <option value="null">Unassigned</option>
          <option value="me">Assign to me</option>
          ${options(cat.members)}
        </select></label
      >
      <label
        >Project<select value=${d.project} onChange=${(e: Event) => change({ project: val(e) })}>
          <option value="null">No project</option>
          ${options(cat.projects)}
        </select></label
      >
      <label
        >Due date<input
          type="date"
          value=${d.dueDate === 'null' ? '' : d.dueDate}
          onInput=${(e: Event) => change({ dueDate: val(e) || 'null' })}
      /></label>
      <label
        >Estimate<input
          type="number"
          min="0"
          step="any"
          placeholder="No estimate"
          value=${d.estimate === 'null' ? '' : d.estimate}
          onInput=${(e: Event) => change({ estimate: val(e) || 'null' })}
      /></label>
    </div>
    <button class="item" type="button" onClick=${() => show(!labels)}>
      ${icon('tag')}Labels · ${selected.length} ${icon(labels ? 'chevron-down' : 'chevron-right')}
    </button>
    ${labels ? html`<div class="labels">${cat.labels.map((l) => html`<label><input type="checkbox" checked=${selected.includes(l.id)} onChange=${() => change({ labels: selected.includes(l.id) ? selected.filter((k) => k !== l.id) : [...selected, l.id] })} />${dot(l)}${l.name}</label>`)}</div>` : null}
    ${clearing && !valid ? html`<p>Clear all labels separately from other edits.</p>` : null}
    ${error ? html`<p class="error">${error}</p>` : null}
    <footer>
      <button type="button" disabled=${busy} onClick=${close}>Cancel</button
      ><button type="submit" class="primary" disabled=${busy || !valid}>
        ${busy ? 'Saving…' : issue ? 'Save changes' : 'Create issue'}
      </button>
    </footer>
  </form>`
}
