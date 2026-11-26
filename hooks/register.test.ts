import { expect, test } from 'claude-code/testing'
import { bar, label } from './register'

test('bar fills with completed tasks', () => {
  expect(label({})).toBe(undefined)
  expect(label({ a: 'completed', b: 'in_progress', c: 'pending', d: 'pending' })).toBe('📊 task: ███░░░░░░░ 25% · 1/4')
  expect(label({ a: 'completed', b: 'completed' })).toBe('📊 task: ██████████ 100% · 2/2 ✓')
})

test('manual bar shows the current step', () => {
  expect(bar(2, 5, 'Running tests')).toBe('📊 task: ████░░░░░░ 40% · 2/5 · Running tests')
  expect(bar(0, 0)).toBe(undefined)
})

test('progress tool sets the status line', async ($, on) => {
  const labels: unknown[] = []
  on('ui.status', (_$, e) => {
    labels.push(e.text)
    return { value: undefined }
  })
  await $.tool.call({ tool: 'mcp__task-progress__progress', done: 1, total: 4, step: 'Build' } as never)
  expect(labels.at(-1)).toBe('📊 task: ███░░░░░░░ 25% · 1/4 · Build')
})
