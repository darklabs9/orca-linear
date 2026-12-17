import { assert, test } from 'orca/testing'
import { query, mutation } from './worker.ts'
const scope = { team: 'studio', workspace: 'ws' }
const current = { ...scope, issue: 'ENG-21', writeId: '81ccf2b3-bca9-4d2a-a34c-64738ad22945' }
test('filters and pagination keep their workspace and team', () => {
  const args = query({ ...scope, page: 'My issues', assignee: 'X', priority: '0', cursor: 'next', limit: 10000 })
  assert.deepEqual(args, [
    'list-issues',
    '--team',
    'studio',
    '--workspace',
    'ws',
    '--limit',
    '500',
    '--priority',
    '0',
    '--assignee',
    'me',
    '--cursor',
    'next'
  ])
})
test('custom views use their own read operation', () => {
  assert.deepEqual(query({ ...scope, page: 'All issues', view: 'example' }), [
    'view',
    'issues',
    'example',
    '--limit',
    '80',
    '--workspace',
    'ws'
  ])
})
test('creates issues with separate arguments and sends markdown through stdin', () => {
  const r = mutation({
    ...scope,
    writeId: current.writeId,
    data: { title: 'A & B', description: '--example\nsecond line', parent: 'ENG-21', labels: ['a', 'b'] }
  })
  assert.equal(r.input, '--example\nsecond line')
  assert.equal(r.args.includes('A & B'), true)
  assert.equal(r.args.includes('--example'), false)
  assert.equal(r.args.filter((v) => v === '--label').length, 2)
  assert.equal(r.args.includes('--parent-id'), true)
})
test('a status move never overwrites other fields', () => {
  const r = mutation({ ...current, data: { state: 'Done' } })
  assert.deepEqual(r.args, [
    'save-issue',
    'ENG-21',
    '--workspace',
    'ws',
    '--write-id',
    current.writeId,
    '--state',
    'Done'
  ])
})
test('comment replies are scoped and the body stays off the command line', () => {
  const r = mutation({ ...current, comment: 'Reply', reply: 'abc' })
  assert.equal(r.input, 'Reply')
  assert.equal(r.args.includes('Reply'), false)
  assert.equal(r.args.includes('--reply-to'), true)
})
test('clearing labels removes the known labels only', () => {
  assert.deepEqual(mutation({ ...current, remove: ['abc'] }).args, [
    'label',
    'remove',
    'ENG-21',
    '--label',
    'abc',
    '--workspace',
    'ws'
  ])
})
test('rejects injected flags, blank text and unexpected targets', () => {
  assert.throws(() => query({ ...scope, page: 'My issues', query: '--environment' }))
  assert.throws(() => mutation({ ...current, issue: '--current', comment: 'Hello' }))
  assert.throws(() => mutation({ ...current, comment: ' ' }))
  assert.throws(() => mutation({ ...current, link: 'file:///local' }))
  assert.throws(() => mutation({ ...current, link: 'https://name:pass@example.org/' }))
  assert.throws(() => mutation({ ...current, relation: 'other', related: 'ENG-22' }))
})
