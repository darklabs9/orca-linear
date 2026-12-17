import { html, render, useState, useEffect, useRef } from './vendor/preact.mjs'
import type { Catalog, Preferences, Issue, Detail, Mutation, Draft, Team, Query, Entity, Page } from './protocol'
import { empty, button, icon, cmd, fields, options, priorities, dot, val, text, uuid } from './ui'
import { Editor } from './edit'
import { IssuePage } from './detail'
import { Issues } from './list'
import { css } from './style'
const req = orca.plugin.request
const wait = { timeoutMs: 60000 }
const defaults: Preferences = {
  group: 'Status',
  sort: 'Priority',
  fields: ['ID', 'Status', 'Priority', 'Labels', 'Assignee', 'Due date'],
  favorites: [],
  theme: 'Dark'
}
const clearPage = { issues: [], cursor: '', more: false }
const sections = ['All issues', 'Active', 'Backlog', 'Triage', 'My issues', 'Favorites', 'Projects', 'Cycles', 'Views']
type Filters = Pick<Query, 'query' | 'label' | 'state' | 'project' | 'assignee' | 'priority' | 'cycle' | 'view'>
function App() {
  const [teams, setTeams] = useState<Team[]>([]),
    [prefs, setPrefs] = useState<Preferences>(defaults),
    [cat, catalog] = useState<Catalog>(empty)
  const [page, setPage] = useState('Active'),
    [filters, setFilters] = useState<Filters>({}),
    [list, setList] = useState<Page>(clearPage)
  const [refresh, bump] = useState(0),
    [initial, retry] = useState(0),
    [busy, working] = useState(true),
    [posting, post] = useState(false)
  const [error, warn] = useState(''),
    [modal, menu] = useState(''),
    [term, search] = useState(''),
    [command, find] = useState('')
  const [detail, read] = useState<Detail | null>(null),
    [preset, setPreset] = useState<Draft>({}),
    [focus, setFocus] = useState(-1)
  const [quickItem, chooseItem] = useState<Issue | null>(null)
  function quick(i: Issue) {
    chooseItem(i)
    menu('quick')
  }
  const [pending, move] = useState<{ issue: Issue; state: Entity } | null>(null)
  const [viewName, rename] = useState('')
  const saved = prefs.saved || []
  const [trail, path] = useState<string[]>([])
  const rev = useRef(0),
    seq = useRef(0),
    writing = useRef(false)
  const team = teams.find((t) => t.id === prefs.team) || teams[0]
  const scope = { team: team?.id || '', workspace: team?.workspace.id || '' }
  const reload = () => bump((n) => n + 1)
  function prefer(p: Preferences) {
    const next = { ...prefs, ...p }
    setPrefs(next)
    req('lin.prefs', next).catch((e) => warn(text(e)))
  }
  const favorites = prefs.favorites || []
  function star(i: Issue) {
    prefer({
      favorites: favorites.includes(i.identifier)
        ? favorites.filter((k) => k !== i.identifier)
        : [i.identifier, ...favorites]
    })
  }
  useEffect(() => {
    let live = true
    working(true)
    warn('')
    req('lin.teams', {}, wait)
      .then((r) => {
        if (!live) return
        if (!r.teams.length) throw Error('Connect Linear in Orca settings and try again.')
        setPrefs({ ...defaults, ...r.prefs })
        setTeams(r.teams)
      })
      .catch((e) => {
        if (live) {
          working(false)
          warn(text(e))
        }
      })
    return () => {
      live = false
    }
  }, [initial])
  useEffect(() => {
    if (!team) return
    let live = true
    req('lin.catalog', scope, wait).then(
      (c) => {
        if (live) catalog(c)
      },
      (e) => {
        if (live) warn(text(e))
      }
    )
    return () => {
      live = false
    }
  }, [team, refresh])
  const directory = ['Views', 'Projects', 'Cycles'].includes(page)
  const query: Query = { ...scope, page, ...filters }
  if (!filters.state) {
    if (page === 'Active') query.state = 'open'
    if (page === 'Backlog') query.state = 'backlog'
    if (page === 'Triage') query.state = 'triage'
  }
  if (page === 'Favorites' || filters.view) query.limit = 300
  async function load(append = false) {
    const id = ++seq.current
    working(true)
    warn('')
    try {
      let result: Page
      if (page === 'Favorites') {
        const targets = favorites.filter((k) => k.startsWith(team.key + '-'))
        const items: Issue[] = []
        for (const k of targets) {
          if (id !== seq.current) return
          const result = await req('lin.detail', { ...scope, issue: k }, wait)
          if (result.issue.team.id === team.id) items.push(result.issue)
        }
        result = { issues: items, cursor: '', more: false }
      } else result = await req('lin.list', append ? { ...query, cursor: list.cursor } : query, wait)
      if (id !== seq.current) return
      const combined = append ? list.issues.concat(result.issues) : result.issues
      setList({ ...result, issues: [...new Map(combined.map((i) => [i.id, i])).values()] })
    } catch (e) {
      if (id === seq.current) warn(text(e))
    } finally {
      if (id === seq.current) working(false)
    }
  }
  useEffect(() => {
    if (!team) return
    if (directory) {
      seq.current++
      working(false)
      return
    }
    void load()
    return () => {
      seq.current++
    }
  }, [team, page, filters, refresh, page === 'Favorites' ? favorites.join() : ''])
  function close() {
    if (!writing.current) {
      menu('')
      find('')
      warn('')
    }
  }
  function navigate(to: string, f: Filters = {}) {
    rev.current++
    path([])
    read(null)
    setList(clearPage)
    setFocus(-1)
    setFilters(f)
    setPage(to)
    search(f.query || '')
    close()
  }
  function changeTeam(id: string) {
    catalog(empty)
    prefer({ team: id })
    navigate('Active')
  }
  async function open(key: string, history = detail ? [...trail, detail.issue.identifier] : []) {
    const id = ++rev.current
    close()
    working(true)
    try {
      const r = await req('lin.detail', { ...scope, issue: key }, wait)
      if (id === rev.current) {
        read(r)
        path(history)
        window.scrollTo(0, 0)
      }
    } catch (e) {
      if (id === rev.current) warn(text(e))
    } finally {
      if (id === rev.current) working(false)
    }
  }
  function back() {
    if (trail.length) void open(trail[trail.length - 1], trail.slice(0, -1))
    else {
      rev.current++
      read(null)
      working(false)
      warn('')
    }
  }
  function create(p: Draft = {}) {
    setPreset({ ...(!p.parent && filters.project ? { project: filters.project } : {}), ...p })
    warn('')
    menu('new')
  }
  async function save(m: Mutation) {
    if (writing.current) return false
    writing.current = true
    post(true)
    warn('')
    try {
      const r = await req('lin.save', m, wait)
      menu('')
      move(null)
      reload()
      if (detail || !m.issue) {
        const key = r.identifier || detail?.issue.identifier
        if (key) await open(key, m.issue ? trail : detail ? [...trail, detail.issue.identifier] : [])
      }
      return true
    } catch (e) {
      warn(text(e))
      return false
    } finally {
      post(false)
      writing.current = false
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (posting || !team) return
      if (e.key === 'Escape') {
        e.preventDefault()
        if (modal) close()
        else if (detail) back()
        return
      }
      if ((e.target as HTMLElement)?.matches('input,textarea,select,[contenteditable]')) return
      const k = e.key.toLowerCase()
      if ((e.metaKey || e.ctrlKey) && k === 'k') {
        e.preventDefault()
        menu('command')
        return
      }
      if (modal) return
      if ((e.metaKey || e.ctrlKey) && k === 'b') {
        e.preventDefault()
        prefer({ board: !prefs.board })
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (k === 's' && !detail) {
        const active = document.querySelector<HTMLButtonElement>('[data-idx="' + focus + '"]')?.dataset.id
        const row = list.issues.find((i) => i.identifier === active)
        if (row) quick(row)
      }
      if (k === 'c') create()
      if (k === 'e' && detail) menu('edit')
      if (detail) return
      if (k === 'v' && e.shiftKey) menu('Display')
      if (k === 'f') menu('Filter')
      if (k === '/') {
        e.preventDefault()
        menu('Search')
      }
      if (['j', 'k', 'arrowdown', 'arrowup', 'enter'].includes(k)) {
        const rows = document.querySelectorAll<HTMLButtonElement>('[data-idx]')
        if (!rows.length) return
        e.preventDefault()
        if (k === 'enter') {
          rows[focus]?.click()
          return
        }
        const n = Math.max(0, Math.min(rows.length - 1, focus + (['j', 'arrowdown'].includes(k) ? 1 : -1)))
        setFocus(n)
        rows[n]?.scrollIntoView({ block: 'nearest' })
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (modal) document.querySelector<HTMLInputElement>('.sheet input[autofocus]')?.focus()
  }, [modal])
  const errorBox = error ? html`<div class="error">${error} ${button('x', 'Dismiss', () => warn(''))}</div>` : null
  if (!team)
    return html`<div class="blank">
      ${busy ? 'Connecting to Linear…' : error}${!busy ? html`<button class="outline" onClick=${() => retry((n) => n + 1)}>Retry</button>` : null}
    </div>`
  const rows = list.issues.filter((i) => {
    if (page === 'Favorites') {
      if (filters.state && i.state.id !== filters.state) return false
      if (filters.label && !i.labels?.some((l) => l.id === filters.label)) return false
      if (filters.project && filters.project !== i.project?.id) return false
      if (filters.priority && Number(filters.priority) !== i.priority) return false
    }
    if (page === 'Active' && !filters.state && ['backlog', 'triage'].includes(i.state.type || '')) return false
    if (
      (page === 'Favorites' || filters.view) &&
      filters.query &&
      !(i.title + ' ' + i.identifier).toLowerCase().includes(filters.query.toLowerCase())
    )
      return false
    return true
  })
  function field(title: string, k: keyof Filters, items: Entity[]) {
    return html`<label
      >${title}<select
        aria-label=${title}
        value=${filters[k] || ''}
        onChange=${(e: Event) => {
          setList(clearPage)
          setFilters({ ...filters, [k]: val(e) })
        }}
      >
        <option value="">Any</option>
        ${options(items)}
      </select></label
    >`
  }
  function displaySelect(k: 'group' | 'sort', title: string, values: string[]) {
    return html`<label
      >${title}<select aria-label=${title} value=${prefs[k]} onChange=${(e: Event) => prefer({ [k]: val(e) })}>
        ${values.map((s) => html`<option value=${s}>${s}</option>`)}
      </select></label
    >`
  }
  const nav = sections.map((s, i) => ({
    s,
    ico: [
      'layers',
      'circle-dot',
      'circle-dashed',
      'inbox',
      'user-round',
      'star',
      'box',
      'rotate-ccw',
      'square-dashed-kanban'
    ][i]
  }))
  const panel = () => {
    if (modal === 'quick' && quickItem)
      return html`<div class="row">
          <strong class="grow">${quickItem.identifier}</strong>${button('x', 'Close', close)}
        </div>
        <p>${quickItem.title}</p>
        ${cmd('Open issue', '', () => open(quickItem.identifier), 'file-text')}
        ${cmd('Create sub-issue', '', () => create({ parent: quickItem.identifier }), 'list-tree')}
        ${cmd(
          favorites.includes(quickItem.identifier) ? 'Remove favorite' : 'Add favorite',
          '',
          () => {
            star(quickItem)
            close()
          },
          'star'
        )}
        <hr />
        <p class="caption">Change status</p>
        ${cat.states.map(
          (state) =>
            html`<button
              class="item"
              disabled=${state.id === quickItem.state.id}
              onClick=${() => {
                move({ issue: quickItem, state })
                menu('move')
              }}
            >
              ${dot(state)}${state.name} ${state.id === quickItem.state.id ? icon('check') : null}
            </button>`
        )}`
    if (modal === 'new' || modal === 'edit')
      return html`<${Editor}
        issue=${modal === 'edit' ? detail?.issue : undefined}
        preset=${modal === 'new' ? preset : {}}
        cat=${cat}
        team=${team}
        close=${close}
        save=${save}
        busy=${posting}
        error=${error}
      />`
    if (modal === 'move' && pending)
      return html`<h3>Move ${pending.issue.identifier} to ${pending.state.name}?</h3>
        <p>${pending.issue.title}</p>
        ${errorBox}
        <footer>
          <button onClick=${close}>Cancel</button
          ><button
            class="primary"
            disabled=${posting}
            onClick=${() => save({ ...scope, issue: pending.issue.identifier, data: { state: pending.state.id }, writeId: uuid() })}
          >
            Move issue
          </button>
        </footer>`
    if (modal === 'nav' || modal === 'command') {
      const match = (s: string) => s.toLowerCase().includes(command.toLowerCase())
      return html`${
          modal === 'command'
            ? html`<input
                autofocus
                class="wide"
                placeholder="Type a command or issue ID…"
                value=${command}
                onInput=${(e: Event) => find(val(e))}
              />`
            : html`<div class="row">
                  <b class="grow">${team.workspace.name}</b
                  >${button(prefs.theme === 'Light' ? 'moon' : 'sun', 'Toggle theme', () => prefer({ theme: prefs.theme === 'Light' ? 'Dark' : 'Light' }))}${button('x', 'Close', close)}
                </div>
                <p class="caption">Your teams</p>
                ${teams.map((t) => html`<button class=${'item ' + (t.id === team.id ? 'selected' : '')} onClick=${() => changeTeam(t.id)}>${icon('layers')}${t.name} <small>${t.key}</small>${t.id === team.id ? icon('check') : null}</button>`)}`
        }
        <p class="caption">Workspace</p>
        ${nav.filter((n) => match(n.s)).map((n) => cmd(n.s, '', () => navigate(n.s), n.ico))}
        <hr />
        ${match('New issue') ? cmd('New issue', 'C', () => create(), 'square-pen') : null}
        ${match('Display') ? cmd('Display', '⇧ V', () => menu('Display'), 'sliders-horizontal') : null}
        ${cmd(
          'Search issues',
          '/',
          () => {
            search(command)
            menu('Search')
          },
          'search'
        )}
        ${
          command
            ? rows
                .filter((i) => match(i.identifier + ' ' + i.title))
                .slice(0, 8)
                .map((i) => cmd(i.identifier + ' ' + i.title, '', () => open(i.identifier), 'circle-dot'))
            : null
        }`
    }
    if (modal === 'Search')
      return html`<form
        onSubmit=${(e: Event) => {
          e.preventDefault()
          if (/^[A-Z0-9_]+-\d+$/i.test(term.trim())) void open(term.trim().toUpperCase())
          else navigate('All issues', { query: term.trim() })
        }}
      >
        <input
          autofocus
          class="wide"
          aria-label="Search issues"
          placeholder="Search issues…"
          value=${term}
          onInput=${(e: Event) => search(val(e))}
        />
        <footer><button class="primary">Search ${team.key}</button></footer>
      </form>`
    if (modal === 'saveView')
      return html`<form
        onSubmit=${(e: Event) => {
          e.preventDefault()
          if (!viewName.trim()) return
          prefer({ saved: [...saved, { team: team.id, page, name: viewName.trim(), filters }] })
          rename('')
          close()
        }}
      >
        <h3>Save a local view</h3>
        <input
          autofocus
          class="wide"
          aria-label="View name"
          placeholder="View name"
          value=${viewName}
          onInput=${(e: Event) => rename(val(e))}
        />
        <footer><button class="primary" disabled=${!viewName.trim()}>Save view</button></footer>
      </form>`
    if (modal === 'Filter')
      return html`<h3>Filter issues</h3>
        <div class="properties">
          ${field('Status', 'state', cat.states)}${field(
            'Priority',
            'priority',
            priorities.map((name, i) => ({ id: String(i), name }))
          )}
          ${page !== 'My issues' && page !== 'Favorites' ? field('Assignee', 'assignee', [{ id: 'me', name: 'Me' }, { id: 'null', name: 'Unassigned' }, ...cat.members]) : null}
          ${field('Project', 'project', cat.projects)}${field('Label', 'label', cat.labels)}
          ${
            page !== 'Favorites'
              ? html`<label
                  >Cycle<input
                    placeholder="Name or number"
                    value=${filters.cycle || ''}
                    onChange=${(e: Event) => setFilters({ ...filters, cycle: val(e) })}
                /></label>`
              : null
          }
        </div>
        <footer>
          <button onClick=${() => menu('saveView')}>Save view</button
          ><button onClick=${() => navigate(page)}>Clear filters</button
          ><button class="primary" onClick=${close}>Done</button>
        </footer>`
    const props = prefs.fields || []
    return html`<div class="switch">
        ${['List', 'Board'].map((s, i) => html`<button class=${!!i === !!prefs.board ? 'selected' : ''} onClick=${() => prefer({ board: !!i })}>${icon(i ? 'columns-3' : 'list', 18)}${s}</button>`)}
      </div>
      <div class="properties">
        ${displaySelect('group', 'Grouping', ['Status', 'Assignee', 'Project', 'Priority', 'None'])}${displaySelect('sort', 'Ordering', ['Priority', 'Updated', 'Created', 'Due date', 'Title', 'Assignee'])}
        <label
          >Reverse order<input
            type="checkbox"
            checked=${!!prefs.reverse}
            onChange=${() => prefer({ reverse: !prefs.reverse })}
        /></label>
        <label
          >Show empty groups<input
            type="checkbox"
            checked=${!!prefs.empty}
            onChange=${() => prefer({ empty: !prefs.empty })}
        /></label>
      </div>
      <hr />
      <p class="caption">Display properties</p>
      <div class="wrap">
        ${fields.map((f) => html`<button class=${props.includes(f) ? 'selected' : 'outline'} onClick=${() => prefer({ fields: props.includes(f) ? props.filter((k) => k !== f) : [...props, f] })}>${f}</button>`)}
      </div>
      <footer>
        <button onClick=${() => prefer({ ...defaults, board: false, reverse: false, empty: false, favorites })}>
          Reset</button
        ><button class="primary" onClick=${close}>Done</button>
      </footer>`
  }
  const filterCount = Object.values(filters).filter(Boolean).length
  const directoryItems = page === 'Projects' ? cat.projects : cat.views
  return html`<main class=${prefs.theme === 'Light' ? 'light' : ''}>
    ${!modal ? errorBox : null}${busy ? html`<div class="loading" />` : null}
    ${
      detail
        ? html`<${IssuePage}
            key=${detail.issue.id}
            detail=${detail}
            team=${team}
            save=${save}
            busy=${posting}
            edit=${() => menu('edit')}
            sub=${() => create({ parent: detail.issue.identifier })}
            go=${(key: string) => open(key)}
            close=${back}
            star=${() => star(detail.issue)}
            favorite=${favorites.includes(detail.issue.identifier)}
          />`
        : html` <header>
              <button class="brand" onClick=${() => menu('nav')}>
                <span class="mark"></span>${team.workspace.name} ${icon('chevron-down', 12)}</button
              ><span class="grow crumb">${team.key}</span>
              ${button('command', 'Command menu', () => menu('command'))}${button('search', 'Search issues', () => menu('Search'))}${button('refresh-cw', 'Refresh', reload)}${button('square-pen', 'New issue', () => create(), 'compose')}
            </header>
            <div class="toolbar">
              ${button('panel-left', 'Navigation', () => menu('nav'))}<button
                class="grow sectionName"
                onClick=${() => menu('nav')}
              >
                ${page} ${icon('chevron-down', 12)}
              </button>
              ${!directory && !filters.view ? html`<button class="outline" onClick=${() => menu('Filter')}>${icon('list-filter', 13)} Filter ${filterCount || ''}</button>` : null}
              ${!directory ? html`<button class="outline" onClick=${() => menu('Display')}>${icon('sliders-horizontal', 13)} Display</button>` : null}
            </div>
            ${cat.warnings?.length ? html`<small class="warn">${cat.warnings.join(' ')}</small>` : null}
            ${
              filterCount
                ? html`<div class="filters wrap">
                    ${Object.entries(filters)
                      .filter(([, v]) => v)
                      .map(
                        ([k, v]) =>
                          html`<button
                            class="selected"
                            onClick=${() => {
                              const f = { ...filters }
                              delete f[k as keyof Filters]
                              navigate(page, f)
                            }}
                          >
                            ${k} ·
                            ${[...cat.states, ...cat.projects, ...cat.views, ...cat.labels, ...cat.members].find((o) => o.id === v)?.name || (k === 'priority' ? priorities[Number(v)] : v)}
                            ×
                          </button>`
                      )}
                  </div>`
                : null
            }
            ${
              directory
                ? page === 'Cycles'
                  ? html`<form
                      class="row filters"
                      onSubmit=${(e: Event) => {
                        e.preventDefault()
                        navigate('All issues', { cycle: term.trim() })
                      }}
                    >
                      <input
                        class="grow"
                        required
                        placeholder="Cycle name or number"
                        value=${term}
                        onInput=${(e: Event) => search(val(e))}
                      /><button class="primary">Show issues</button>
                    </form>`
                  : html`<div class="directory">
                      ${
                        page === 'Views'
                          ? saved
                              .filter((v) => v.team === team.id)
                              .map(
                                (v) =>
                                  html`<div class="row">
                                    <button class="item grow" onClick=${() => navigate(v.page, v.filters)}>
                                      ${icon('bookmark')}${v.name} <small>Local</small></button
                                    >${button('x', 'Remove local view ' + v.name, () => prefer({ saved: saved.filter((x) => x !== v) }))}
                                  </div>`
                              )
                          : null
                      }
                      ${directoryItems.map((o) => cmd(o.name, '', () => navigate('All issues', page === 'Projects' ? { project: o.id } : { view: o.id }), page === 'Projects' ? 'box' : 'square-dashed-kanban'))}${!directoryItems.length && !(page === 'Views' && saved.some((v) => v.team === team.id)) ? html`<div class="blank">No ${page.toLowerCase()} available</div>` : null}
                    </div>`
                : html` <${Issues}
                      rows=${rows}
                      prefs=${prefs}
                      cat=${cat}
                      quick=${quick}
                      open=${(k: string) => open(k)}
                      star=${star}
                      create=${create}
                      move=${(issue: Issue, state: Entity) => {
                        move({ issue, state })
                        menu('move')
                      }}
                      focus=${focus}
                      setFocus=${setFocus}
                    />
                    ${!rows.length && !busy ? html`<div class="blank">${icon('layers', 26)}No matching issues${filterCount ? html`<button class="outline" onClick=${() => navigate(page)}>Clear filters</button>` : null}</div>` : null}
                    <div class="foot">
                      <small>${busy ? 'Loading…' : rows.length + ' shown'}</small
                      >${list.more ? html`<button disabled=${busy} onClick=${() => (list.cursor ? load(true) : setFilters({ ...filters }))}>${list.cursor ? 'Load more' : 'Refresh limited results'}</button>` : null}
                    </div>`
            }`
    }
    ${
      modal
        ? html`<div
            class="scrim"
            onClick=${(e: Event) => {
              if (e.target === e.currentTarget) close()
            }}
          >
            <div role="dialog" aria-label=${modal} class=${'sheet ' + modal}>${panel()}</div>
          </div>`
        : null
    }
  </main>`
}
const style = document.createElement('style')
style.textContent = css
document.head.appendChild(style)
render(html`<${App} />`, document.body)
