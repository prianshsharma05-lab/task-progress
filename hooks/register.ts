import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Manual, Tasks } from '../types'

const tasks = atom({ plugin: 'task-progress', key: 'tasks' } as const, {} as Tasks)
const manual = atom({ plugin: 'task-progress', key: 'manual' } as const, null as Manual)
const CELLS = 10
const TOOL = 'mcp__task-progress__progress'

export function bar(done: number, total: number, step?: string): string | undefined {
  if (total <= 0) return undefined
  const d = Math.max(0, Math.min(done, total))
  const pct = Math.round((d / total) * 100)
  const filled = Math.round((d / total) * CELLS)
  const cells = '█'.repeat(filled) + '░'.repeat(CELLS - filled)
  const tail = d === total ? ' ✓' : step ? ` · ${step.slice(0, 40)}` : ''
  return `📊 task: ${cells} ${pct}% · ${d}/${total}${tail}`
}

/** Second bar: how far the step now under way has got. */
export function stepBar(done: number, total: number): string | undefined {
  if (!(total > 0)) return undefined
  const d = Math.max(0, Math.min(done, total))
  const pct = Math.round((d / total) * 100)
  const filled = Math.round((d / total) * CELLS)
  return `   ↳ step: ${'█'.repeat(filled)}${'░'.repeat(CELLS - filled)} ${pct}% · ${d}/${total}`
}

export function manualLabel(m: NonNullable<Manual>): string | undefined {
  const main = bar(m.done, m.total, m.step)
  const sub = m.done < m.total ? stepBar(m.stepDone ?? 0, m.stepTotal ?? 0) : undefined
  return main && sub ? `${main}\n${sub}` : main
}

export function label(list: Tasks): string | undefined {
  const all = Object.values(list)
  return bar(all.filter(s => s === 'completed').length, all.length)
}

async function show($: EngineInterface) {
  const [m, t] = await Promise.all([read($, manual), read($, tasks)])
  $.ui.status(m ? manualLabel(m) : label(t))
}

async function setTasks($: EngineInterface, fn: (t: Tasks) => Tasks) {
  await update($, tasks, fn)
  await show($)
}

const isFinished = (m: Manual, t: Tasks) => {
  if (m) return m.done >= m.total
  const all = Object.values(t)
  return all.length > 0 && all.every(s => s === 'completed')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: 'progress',
      description:
        "Updates the user's task progress bar. For any job of 3+ steps, call it with done=0 and the step count before starting, then after each step finishes. Call with total=0 to clear it. For a long step with parts of its own, also pass stepDone/stepTotal to fill the second bar (progress of the current step).",
      inputSchema: {
        type: 'object',
        properties: {
          done: { type: 'number', description: 'Steps finished so far' },
          total: { type: 'number', description: 'Total steps in the job (0 clears the bar)' },
          step: { type: 'string', description: 'Short name of the step now under way' },
          stepDone: { type: 'number', description: 'Parts of the current step finished (second bar)' },
          stepTotal: { type: 'number', description: 'Parts in the current step (omit or 0 hides the second bar)' },
        },
        required: ['done', 'total'],
      },
      isDeferred: false,
    })
    await show($)
    return next(e)
  })

  on('tool.run', { tool: TOOL }, async ($, e) => {
    const input = e as unknown as { done: number; total: number; step?: string; stepDone?: number; stepTotal?: number }
    const value: Manual =
      input.total > 0
        ? { done: input.done, total: input.total, step: input.step, stepDone: input.stepDone, stepTotal: input.stepTotal }
        : null
    await update($, manual, () => value)
    await show($)
    return { result: value ? `Bar at ${input.done}/${input.total}.` : 'Bar cleared.' }
  })

  on('prompt.compose', async ($, e, next) => {
    const { sections } = await next(e)
    return {
      sections: [
        ...sections,
        {
          id: 'task-progress:rule',
          text: `The user has a progress bar. For any job with 3 or more steps, call ${TOOL} with done=0 and the step count before starting, then after each step, ending at done=total. When the step under way has several parts of its own (files, tests, pages), also pass stepDone/stepTotal and update them as parts finish, so the second bar shows the current step. Skip it for one-step answers.`,
          scope: 'session' as const,
        },
      ],
    }
  })

  // A new message after a finished job starts fresh.
  on('prompt.submit', async ($, e, next) => {
    const [m, t] = await Promise.all([read($, manual), read($, tasks)])
    if (isFinished(m, t)) {
      await update($, manual, () => null)
      await setTasks($, () => ({}))
    }
    return next(e)
  })

  on('tool.call', { tool: 'TaskCreate' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && !ran.isError && ran.result?.task?.id) {
      const id = ran.result.task.id
      await setTasks($, t => ({ ...t, [id]: 'pending' }))
    }
    return ran
  })

  on('tool.call', { tool: 'TaskUpdate' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && !ran.isError && ran.result?.success && e.status) {
      const status = e.status
      await setTasks($, t => {
        const copy = { ...t }
        if (status === 'deleted') delete copy[e.taskId]
        else copy[e.taskId] = status
        return copy
      })
    }
    return ran
  })

  on('tool.call', { tool: 'TodoWrite' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && !ran.isError) {
      await setTasks($, () => Object.fromEntries(e.todos.map((todo, i) => [`todo-${i}`, todo.status])))
    }
    return ran
  })
}
