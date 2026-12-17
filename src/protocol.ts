export type Entity = { id: string; name: string; color?: string; type?: string; displayName?: string; key?: string }
export type Team = Entity & { key: string; workspace: Entity }
export type Scope = { team: string; workspace: string }
export type Catalog = {
  members: Entity[]
  labels: Entity[]
  states: Entity[]
  projects: Entity[]
  views: Entity[]
  warnings: string[]
}
export type Issue = {
  id: string
  identifier: string
  title: string
  description?: string
  state: Entity
  priority: number
  assignee?: Entity
  project?: Entity
  labels: Entity[]
  team: Team
  cycle?: Entity
  estimate?: number
  dueDate?: string
  createdAt: string
  updatedAt: string
  url: string
  creator?: Entity
  branchName?: string
}
export type Detail = {
  issue: Issue
  comments: { id: string; user: Entity; createdAt: string; body: string; parentId?: string }[]
  children: Issue[]
  activity: { createdAt: string; actor?: Entity; changes: { field: string; from?: Entity; to?: Entity }[] }[]
  relations: { type: string; relatedIssue?: Issue; issue?: Issue }[]
  attachments: { title: string; url: string }[]
}
export type Query = Scope & {
  page: string
  query?: string
  project?: string
  state?: string
  label?: string
  assignee?: string
  priority?: string
  cursor?: string
  view?: string
  cycle?: string
  limit?: number
}
export type Page = { issues: Issue[]; cursor: string; more: boolean }
export type Draft = {
  title?: string
  description?: string
  priority?: string
  state?: string
  assignee?: string
  estimate?: string
  dueDate?: string
  project?: string
  labels?: string[]
  parent?: string
}
export type Mutation = Scope & {
  issue?: string
  data?: Draft
  comment?: string
  reply?: string
  remove?: string[]
  relation?: string
  related?: string
  link?: string
  writeId: string
}
export type Preferences = {
  team?: string
  board?: boolean
  group?: string
  sort?: string
  reverse?: boolean
  fields?: string[]
  saved?: { team: string; page: string; name: string; filters: Partial<Query> }[]
  favorites?: string[]
  empty?: boolean
  theme?: string
}
declare module 'orca' {
  interface PluginRequests {
    'lin.teams': { input: {}; output: { teams: Team[]; prefs: Preferences } }
    'lin.catalog': { input: Scope; output: Catalog }
    'lin.list': { input: Query; output: Page }
    'lin.detail': { input: Scope & { issue: string }; output: Detail }
    'lin.save': { input: Mutation; output: { identifier: string } }
    'lin.prefs': { input: Preferences; output: boolean }
  }
}
