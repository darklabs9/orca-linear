import { html, useState } from './vendor/preact.mjs'
import type { Detail, Issue, Mutation, Team } from './protocol'
import { priority, priorities, status, avatar, name, icon, label, val, short, uuid, button, external } from './ui'

function body(source: string) {
  return (source || '').split(/(```[\s\S]*?```)/).map((part) =>
    part.startsWith('```')
      ? html`<pre>${part.slice(3, -3)}</pre>`
      : part.split('\n').map((line) => {
          const heading = /^#{1,4} /.test(line)
          const bits = line
            .replace(/^#{1,4} /, '')
            .replace(/^[-*] /, '• ')
            .split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)]+\))/)
            .map((t) => {
              if (t.startsWith('**') && t.endsWith('**')) return html`<strong>${t.slice(2, -2)}</strong>`
              if (t.startsWith('`') && t.endsWith('`')) return html`<code>${t.slice(1, -1)}</code>`
              const link = /^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/.exec(t)
              return link ? html`<button class="link" onClick=${() => external(link[2])}>${link[1]}</button>` : t
            })
          return html`<div class=${heading ? 'heading' : ''}>${bits}${!line ? '\u00a0' : ''}</div>`
        })
  )
}
type Props = {
  detail: Detail
  team: Team
  close: () => void
  edit: () => void
  sub: () => void
  go: (id: string) => void
  save: (m: Mutation) => Promise<boolean>
  busy: boolean
  star: () => void
  favorite: boolean
}
export function IssuePage({ detail, team, close, edit, sub, go, save, busy, star, favorite }: Props) {
  const i = detail.issue
  const [tab, set] = useState('Comments'),
    [comment, type] = useState(''),
    [reply, respond] = useState(''),
    [link, change] = useState(''),
    [relation, relate] = useState('related'),
    [show, more] = useState(false)
  const scope = { team: team.id, workspace: team.workspace.id, issue: i.identifier }
  const child = (c: Issue) =>
    c && c.identifier
      ? html`<button class="item" onClick=${() => go(c.identifier)}>
          ${status(c.state)}<small>${c.identifier}</small><span>${c.title}</span>
        </button>`
      : null
  return html`<div class="detail">
    <header>
      ${button('arrow-left', 'Back', close)}<span class="grow">${team.name} / ${i.identifier}</span
      >${button('star', 'Favorite', star, favorite ? 'gold' : '')}${button('arrow-up-right', 'Open on Linear', () => external(i.url))}<button
        class="outline"
        onClick=${edit}
      >
        ${icon('square-pen', 13)} Edit
      </button>
    </header>
    <article>
      <h1>${i.title}</h1>
      <div class="wrap attrs">
        <button onClick=${edit}>${status(i.state)}${i.state.name}</button
        ><button onClick=${edit}>${priority(i.priority)}${priorities[i.priority]}</button>
        <button onClick=${edit}>${avatar(i.assignee)}${name(i.assignee)}</button>
        ${i.project ? html`<button onClick=${edit}>${icon('box', 13)}${i.project.name}</button>` : null}
        ${i.dueDate ? html`<button onClick=${edit}>${icon('calendar-days', 13)}${i.dueDate}</button>` : null}
        ${i.estimate != null ? html`<button onClick=${edit}>${i.estimate} pts</button>` : null} ${i.labels?.map(label)}
      </div>
      <div class="prose">${body(i.description || '')}</div>
      <small>Created ${short(i.createdAt)} by ${name(i.creator)} · Updated ${short(i.updatedAt)}</small>
      <section>
        <div class="row">
          <b class="grow">Sub-issues · ${detail.children.length}</b>${button('plus', 'Create sub-issue', sub)}
        </div>
        ${detail.children.map(child)}
      </section>
      <section>
        <div class="row">
          <b class="grow">Relations & links</b>${button('plus', 'Add a link or relation', () => more(!show))}
        </div>
        ${detail.relations.map((r) => html`<small>${r.type}</small>${child((r.relatedIssue || r.issue)!)}`)}
        ${detail.attachments.map((a) => html`<button class="item" onClick=${() => external(a.url)}>${icon('link-2')}${a.title || a.url}</button>`)}
        ${
          show
            ? html`<div class="row">
                <select value=${relation} onChange=${(e: Event) => relate(val(e))}>
                  ${['related', 'blocks', 'blocked-by', 'duplicate-of', 'link'].map((x) => html`<option>${x}</option>`)}</select
                ><input
                  class="grow"
                  value=${link}
                  placeholder=${relation === 'link' ? 'https://…' : team.key + '-123'}
                  onInput=${(e: Event) => change(val(e))}
                /><button
                  class="outline"
                  disabled=${busy || !link.trim()}
                  onClick=${async () => {
                    if (
                      await save({
                        ...scope,
                        writeId: uuid(),
                        ...(relation === 'link' ? { link } : { relation, related: link.trim().toUpperCase() })
                      })
                    ) {
                      change('')
                      more(false)
                    }
                  }}
                >
                  Add
                </button>
              </div>`
            : null
        }
      </section>
      <section>
        <div class="row">
          ${['Comments', 'Activity'].map((t) => html`<button class=${tab === t ? 'selected' : ''} onClick=${() => set(t)}>${t} ${t === 'Comments' ? detail.comments.length : detail.activity.length}</button>`)}
        </div>
        ${
          tab === 'Comments'
            ? detail.comments.map(
                (c) =>
                  html`<div class="comment">
                    <div class="row">
                      ${avatar(c.user)}<b>${name(c.user)}</b><small class="grow">${short(c.createdAt)}</small
                      ><button onClick=${() => respond(c.id)}>Reply</button>
                    </div>
                    <div class="prose">${body(c.body)}</div>
                  </div>`
              )
            : detail.activity.map(
                (a) =>
                  html`<p class="change">
                    ${name(a.actor)} ·
                    ${a.changes?.map((c) => c.field + (c.to?.name ? ' → ' + c.to.name : '')).join(', ')} ·
                    ${short(a.createdAt)}
                  </p>`
              )
        }
      </section>
      <div class="composer">
        ${reply ? html`<button onClick=${() => respond('')}>Reply to ${name(detail.comments.find((c) => c.id === reply)?.user)} ×</button>` : null}<textarea
          aria-label="Comment"
          placeholder="Leave a comment…"
          value=${comment}
          onInput=${(e: Event) => type(val(e))}
        />
        <footer>
          <button
            class="primary"
            disabled=${busy || !comment.trim()}
            onClick=${async () => {
              if (await save({ ...scope, writeId: uuid(), comment, ...(reply ? { reply } : {}) })) {
                type('')
                respond('')
                set('Comments')
              }
            }}
          >
            ${icon('arrow-up')} Post comment
          </button>
        </footer>
      </div>
    </article>
  </div>`
}
