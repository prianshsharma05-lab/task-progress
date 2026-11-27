import { expect, test } from 'claude-code/testing'
import { bar, label, manualLabel } from './register'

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

test('second bar shows the current step', () => {
  expect(manualLabel({ done: 2, total: 5, step: 'Tests', stepDone: 3, stepTotal: 4 })).toBe(
    '📊 task: ████░░░░░░ 40% · 2/5 · Tests\n   ↳ step: ████████░░ 75% · 3/4',
  )
  expect(manualLabel({ done: 2, total: 5, step: 'Tests' })).toBe('📊 task: ████░░░░░░ 40% · 2/5 · Tests')
  expect(manualLabel({ done: 5, total: 5, stepDone: 1, stepTotal: 4 })).toBe('📊 task: ██████████ 100% · 5/5 ✓')
})
