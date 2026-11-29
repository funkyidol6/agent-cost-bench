# agent-cost-bench

How much does a coding agent spend to finish a task, and how much of that actually needs a frontier model?

This repo is a small, reproducible benchmark for that question. It compares two ways of running the **same agent** on the **same tasks**:

- **Puffin Coder routing**: each step goes to the cheapest model that can handle it (DeepSeek V4.1 Flash, then Qwen3 Coder Next), and the agent escalates to Claude Sonnet only after repeated serious failures.
- **Sonnet on every step**: the identical agent loop, but every step is sent to Claude Sonnet 5.5.

Both arms run Puffin Coder's agent loop. Only the model routing differs. So this measures the routing, not "Puffin vs Claude Code" or "Puffin vs Cursor".

![Cost per finished task](https://puffincoder.com/images/agent-cost-bench.png)

## Results

Every run passed all of its hidden tests.

| Task | Puffin routing | Sonnet every step | Puffin steps | Sonnet steps |
|---|---:|---:|---:|---:|
| Bug fix: `slugify` | $0.003 | $0.104 | 5 | 6 |
| Feature: input validation (POST returns 400s) | $0.013 | $0.094 | 13 | 5 |
| Feature + tests: `parseDuration` | $0.009 | $0.114 | 12 | 6 |
| UI: dark mode toggle with persistence | $0.006 | $0.158 | 10 | 8 |
| **Total** | **$0.031** | **$0.469** | | |

Costs are what OpenRouter actually billed for each run. Raw per-run data, including tokens, calls, steps per model and wall time, is in [`results/results.json`](results/results.json).

Some observations:

- On these tasks the routed agent never needed to escalate. Every step ran on Qwen3 Coder Next.
- The routed arm takes more steps (up to about 2.5x as many), but each step costs roughly 20 to 30 times less.
- Most of an agent's work is reading files, making small edits and running tests. That work rarely needs a frontier model.

## Caveats

- One run per task per arm, on 4 small tasks in one small codebase. Treat these numbers as a data point, not a leaderboard.
- The tasks are small, well-specified web app changes. Bigger, vaguer or cross-cutting work is where escalation to a strong model matters, and this benchmark doesn't test that.
- Prices are OpenRouter's at the time of the run (November 2026).

## How it works

- `fixture/` is a tiny zero-dependency todo app (Node HTTP API plus one HTML page). Each run gets a fresh copy.
- `tasks/*.test.js` are the **hidden tests**. The agent never sees them. They run only after the agent says it's done, and they decide pass or fail.
- `bench.js` runs each task through the agent with each model setup, then grades it and records cost and steps.

## Run it yourself

You need Node 18+, an OpenRouter key, and the Puffin Coder extension source (the folder that contains `src/agent/`).

```bash
export OPENROUTER_API_KEY=sk-or-...
export PUFFIN_EXT=/path/to/puffin-coder/extension
node bench.js                 # all tasks, both arms
ARMS=puffin node bench.js     # only the routed arm
node bench.js slug            # only tasks whose id contains "slug"
```

Results are written to `results/my-results.json`. A full run costs well under $1 in OpenRouter credits.

To test your own agent, keep `fixture/` and `tasks/`. Send each task's goal to your agent in a fresh copy of `fixture/`, then run the matching hidden test with `WS=/path/to/workspace node --test tasks/<task>.test.js`.

## About Puffin Coder

[Puffin Coder](https://puffincoder.com) is a VS Code coding agent that sends each step to the cheapest model that can handle it. You can bring your own key for 16 providers, or use the managed plan.

## License

MIT
