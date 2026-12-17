import type { OrcaWorkerApi } from 'orca/worker'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import type { Entity, Scope, Query, Mutation, Issue } from './protocol.ts'
const mac = '/Applications/Orca.app/Contents/Resources/bin/orca'
const command = existsSync(mac) ? mac : process.platform === 'linux' ? 'orca-ide' : 'orca'
type Raw = Record<string, any>
async function call(args: string[], input?: string): Promise<Raw> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      command,
      ['linear', ...args, '--json'],
      { timeout: 45000, maxBuffer: 12 * 1024 * 1024, windowsHide: true },
      (err, out, stderr) => {
        try {
          const value = JSON.parse(out)
          if (!err && value.ok) return resolve(value.result)
          reject(Error(String(value.error?.message || 'Linear request failed').slice(0, 380)))
        } catch {
          reject(
            Error(
              err?.killed
                ? 'Request timed out. Refresh before retrying.'
                : stderr.slice(0, 200) || 'Check the Orca CLI and your Linear connection.'
            )
          )
        }
      }
    )
    child.stdin?.on('error', () => {})
    child.stdin?.end(input ?? '')
  })
}
function value(s: string) {
  if (typeof s !== 'string' || !s.trim() || s.length > 4000 || /^(?:\s*-)|\0/.test(s))
    throw Error('Invalid or missing Linear argument.')
  return s
}
function scope(s: Scope) {
  return ['--workspace', value(s.workspace)]
}
function team(s: Scope) {
  return ['--team', value(s.team), ...scope(s)]
}
function identifier(s?: string) {
  if (!s || !/^([A-Za-z0-9_]+-\d+|[\da-f]{8}-[\da-f-]{27})$/i.test(s)) throw Error('Enter an issue identifier.')
  return s
}
export function query(q: Query) {
  const count = String(Math.max(1, Math.min(q.limit || 80, 500)))
  if (q.view) return ['view', 'issues', value(q.view), '--limit', count, ...scope(q)]
  const args = ['list-issues', ...team(q), '--limit', count]
  const fields = {
    query: q.query,
    project: q.project,
    state: q.state,
    priority: q.priority,
    label: q.label,
    cycle: q.cycle,
    assignee: q.page === 'My issues' ? 'me' : q.assignee,
    cursor: q.cursor
  }
  for (const [key, v] of Object.entries(fields)) if (v) args.push('--' + key, value(v))
  return args
}
export function mutation(m: Mutation) {
  const w = scope(m)
  const write = ['--write-id', value(m.writeId)]
  if (m.comment !== undefined) {
    if (!m.comment.trim()) throw Error('Enter a comment.')
    return {
      args: [
        'comment',
        'add',
        identifier(m.issue),
        '--body-file',
        '-',
        ...(m.reply ? ['--reply-to', value(m.reply)] : []),
        ...w,
        ...write
      ],
      input: m.comment
    }
  }
  if (m.remove?.length)
    return { args: ['label', 'remove', identifier(m.issue), ...m.remove.flatMap((v) => ['--label', value(v)]), ...w] }
  if (m.relation) {
    if (!['related', 'blocks', 'blocked-by', 'duplicate-of'].includes(m.relation)) throw Error('Invalid relation')
    return {
      args: ['relation', 'add', identifier(m.issue), '--related', identifier(m.related), '--type', m.relation, ...w]
    }
  }
  if (m.link) {
    const url = new URL(m.link)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password)
      throw Error('Enter an HTTP or HTTPS link.')
    return { args: ['attach', identifier(m.issue), '--url', url.href, ...w, ...write] }
  }
  const data = m.data
  if (!data || (!m.issue && !data.title?.trim())) throw Error('An issue title is required.')
  const args = ['save-issue', ...(m.issue ? [identifier(m.issue), ...w] : team(m)), ...write]
  const fields = {
    title: data.title,
    priority: data.priority,
    state: data.state,
    assignee: data.assignee,
    project: data.project,
    estimate: data.estimate,
    'due-date': data.dueDate,
    'parent-id': data.parent
  }
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) args.push('--' + k, value(v))
  if (data.description !== undefined) args.push('--body-file', '-')
  for (const label of data.labels ?? []) args.push('--label', value(label))
  return { args, input: data.description }
}
export default function activate(orca: OrcaWorkerApi) {
  const key = 'preferences'
  orca.panels.handle('lin.teams', async () => {
    const { value } = await orca.host.call('storage.get', { key })
    const { teams } = await call(['team', 'list', '--workspace', 'all'])
    return { teams, prefs: typeof value === 'string' ? JSON.parse(value) : {} }
  })
  orca.panels.handle('lin.prefs', async (prefs) => {
    await orca.host.call('storage.set', { key, value: JSON.stringify(prefs) })
    return true
  })
  orca.panels.handle('lin.catalog', async (s) => {
    const warnings: string[] = []
    async function read(k: string, args: string[]): Promise<Raw[]> {
      try {
        const r = await call(args)
        if (r.truncated) warnings.push('Showing a limited set of ' + k + '.')
        return r[k] ?? []
      } catch {
        warnings.push('Could not load ' + k + '.')
        return []
      }
    }
    const [states, members, labels, projects, views] = await Promise.all([
      read('states', ['team', 'states', ...team(s)]),
      read('members', ['team', 'members', ...team(s)]),
      read('labels', ['team', 'labels', ...team(s)]),
      read('projects', ['project', 'list', '--limit', '300', ...scope(s)]),
      read('views', ['view', 'list', '--model', 'issue', ...scope(s)])
    ])
    const compact = (items: Raw[]) =>
      items.map(({ id, name, color, type, displayName }) => ({
        id,
        name: displayName || name || 'Untitled',
        ...(color ? { color } : {}),
        ...(type ? { type } : {}),
        ...(displayName ? { displayName } : {})
      })) as Entity[]
    return {
      warnings,
      states: compact(states),
      labels: compact(labels),
      members: compact(members),
      projects: compact(projects.filter((p) => !p.teams?.length || p.teams.some((t: Entity) => t.id === s.team))),
      views: compact(views.filter((v) => !v.team || v.team.id === s.team))
    }
  })
  orca.panels.handle('lin.list', async (q) => {
    const result = await call(query(q))
    const issues = (result.issues ?? [])
      .filter((i: Issue) => i.team.id === q.team)
      .map(({ description, ...i }: Issue) => i)
    return { issues, cursor: result.meta?.nextCursor || '', more: !!(result.truncated || result.meta?.hasMore) }
  })
  orca.panels.handle('lin.detail', async (q) => {
    const r = await call(['issue', identifier(q.issue), '--full', ...scope(q)])
    return {
      issue: r.issue,
      comments: r.comments ?? [],
      activity: r.activity ?? [],
      attachments: r.attachments ?? [],
      children: r.children ?? [],
      relations: r.relations ?? []
    }
  })
  orca.panels.handle('lin.save', async (m) => {
    const { args, input } = mutation(m)
    const r = await call(args, input)
    return { identifier: r.issue?.identifier || r.identifier || m.issue || '' }
  })
}
