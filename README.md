# task-progress

A Claude Code mod that shows a percent bar of how far Claude is through a multi-step job, in the status area above the prompt:

```
📊 task: ████░░░░░░ 40% · 2/5 · Running tests
📊 task: ██████████ 100% · 5/5 ✓
```

The mod gives Claude a small `progress` tool and asks it to use it for any job of three or more steps: set the bar to 0 before starting, move it after each step. If your session has Claude Code's built-in task list (TaskCreate/TaskUpdate or TodoWrite), the bar follows that too. Once a job is finished the bar shows ✓ until your next message, then clears.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install task-progress --marketplace prianshsharma05-lab/task-progress
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install task-progress --marketplace prianshsharma05-lab/task-progress
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `prianshsharma05-lab/task-progress`, then Add plugin.

## License

MIT
