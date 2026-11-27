export type Status = 'pending' | 'in_progress' | 'completed'
export type Tasks = Record<string, Status>
export type Manual = { done: number; total: number; step?: string; stepDone?: number; stepTotal?: number } | null

declare module 'claude-code' {
  interface PluginState {
    'task-progress': { tasks: Tasks; manual: Manual }
  }
}
