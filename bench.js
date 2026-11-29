'use strict';
// Puffin Coder benchmark: same 4 tasks, two arms (Puffin routing vs strong model on every step), graded by hidden tests.
const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
const BENCH = __dirname;
const EXT = process.env.PUFFIN_EXT; // path to the Puffin Coder extension folder (contains src/agent)
if (!EXT || !fs.existsSync(path.join(EXT, 'src', 'agent', 'loop.js'))) { console.error('Set PUFFIN_EXT to the Puffin Coder extension folder (it must contain src/agent/loop.js).'); process.exit(2); }
const { Router } = require(EXT + '/src/agent/router'); const { TaskStore, newTask } = require(EXT + '/src/agent/state');
const { TaskRunner } = require(EXT + '/src/agent/loop'); const { UsageLog } = require(EXT + '/src/agent/usage');
const { estimateDifficulty } = require(EXT + '/src/agent/intent'); const { buildEntries } = require(EXT + '/src/agent/llm');
const KEY = (process.env.OPENROUTER_API_KEY || '').trim();
if (!/^sk-or-/.test(KEY)) { console.error('Set OPENROUTER_API_KEY to an OpenRouter key (sk-or-...).'); process.exit(2); }
const M = {
  cheap: { provider: 'openrouter', id: 'deepseek/deepseek-v4.1-flash', tier: 0, ctx: 1048576, price: [0.05, 0.57, null], tools: true },
  mid: { provider: 'openrouter', id: 'qwen/qwen3-coder-next', tier: 1, ctx: 262144, price: [0.12, 0.80, null], tools: true },
  strong: { provider: 'openrouter', id: 'anthropic/claude-sonnet-5.5', tier: 2, ctx: 1000000, price: [2.0, 10.0, 0.2], tools: true },
};
const ARMS = { puffin: [M.cheap, M.mid, M.strong], strong: [M.strong] };
const TASKS = [
  { id: 'slug', name: 'Bug fix: slugify', goal: "Todo slugs look broken: slugify('Hello   World!!') gives 'hello---world--'. Fix slugify in src/slug.js so any run of non-alphanumeric characters becomes a single dash and there are no leading or trailing dashes (e.g. 'Ship v2.0 today' -> 'ship-v2-0-today', '!!!' -> '')." },
  { id: 'validation', name: 'Feature: input validation', goal: "POST /api/todos accepts anything. Make it reject bad input with status 400 and a JSON body { error: '<message>' }: a missing, non-string, empty or whitespace-only title, a title longer than 200 characters, or a request body that is not valid JSON. Valid todos should still return 201." },
  { id: 'duration', name: 'Feature + tests: parseDuration', goal: "Add parseDuration(str) to src/time.js and export it. It is the inverse of formatSeconds: '1h30m' -> 5400, '45s' -> 45, '90m' -> 5400, and spaces are allowed ('1h 5m 10s' -> 3910). It must throw an Error on invalid input such as '', 'abc', '5x' or '1h-2m'. Add tests for it." },
  { id: 'dark_mode', name: 'UI: dark mode toggle', goal: "Add a dark mode toggle to public/index.html: a button with id 'theme-toggle' that toggles a 'dark' class on <body>, dark styles for body.dark, and remember the choice in localStorage so it persists on reload." },
];
const only = process.argv.slice(2);
const results = fs.existsSync(path.join(BENCH, 'results', process.env.RESULTS || 'my-results.json')) ? JSON.parse(fs.readFileSync(path.join(BENCH, 'results', process.env.RESULTS || 'my-results.json'), 'utf8')) : [];
const save = () => fs.writeFileSync(path.join(BENCH, 'results', process.env.RESULTS || 'my-results.json'), JSON.stringify(results, null, 2));

async function runOne(task, arm) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), `pb-${task.id}-${arm}-`)); const root = path.join(base, 'ws');
  fs.cpSync(path.join(BENCH, 'fixture'), root, { recursive: true });
  const store = new TaskStore(path.join(base, 't')); const usage = new UsageLog(path.join(base, 'u'));
  const entries = buildEntries({ byok: { openrouter: KEY }, byokCatalog: ARMS[arm] });
  const router = new Router({ entries, mode: 'balanced' });
  const t = newTask({ goal: task.goal, root }); t.difficulty = estimateDifficulty(task.goal);
  const steps = [];
  const runner = new TaskRunner({ task: t, store, router, usage, settings: { design: { enabled: false }, probe: false, maxCostUsd: 1.0, approveAction: async () => true },
    emit: (type, e) => { if (type === 'step') steps.push({ n: e.n, kind: e.kind || null, model: e.model, tier: e.tier }); } });
  const started = Date.now(); const timer = setTimeout(() => runner.stop(), 10 * 60 * 1000);
  let error = null; try { await runner.run(); } catch (e) { error = String(e.message || e); } finally { clearTimeout(timer); try { await runner.pm.stopAll({ force: true }); } catch (_) {} }
  let passed = false, testOut = '';
  try { testOut = execFileSync(process.execPath, ['--test', path.join(BENCH, 'tasks', task.id + '.test.js')], { env: { ...process.env, WS: root }, timeout: 60000, encoding: 'utf8' }); passed = true; }
  catch (e) { testOut = String(e.stdout || '') + String(e.stderr || ''); }
  const s = usage.summarize(t.id);
  const r = { task: task.id, name: task.name, arm, agent_status: t.status, hidden_tests_pass: passed, cost_usd: s.cost_usd, cost_known: s.cost_known, calls: s.calls, ok_calls: s.ok_calls,
    input_tokens: s.uncached_input + s.cached_input, output_tokens: s.output, steps: t.step, recoveries: t.stats.recoveries || 0,
    strong_steps: steps.filter((x) => x.tier === 2).length, model_steps: steps.reduce((o, x) => (o[x.model] = (o[x.model] || 0) + 1, o), {}),
    fail_kinds: (t.diag || []).reduce((o, d) => (o[d.kind] = (o[d.kind] || 0) + 1, o), {}), seconds: Math.round((Date.now() - started) / 1000), error, test_tail: passed ? '' : testOut.split('\n').filter((l) => /not ok|Error|expected|actual/.test(l)).slice(0, 6).join(' | '), workspace: root, at: new Date().toISOString() };
  return r;
}
(async () => {
  for (const task of TASKS) for (const arm of (process.env.ARMS ? process.env.ARMS.split(',') : ['puffin', 'strong'])) {
    const tag = task.id + ':' + arm; if (only.length && !only.some((o) => tag.includes(o))) continue;
    if (results.some((r) => r.task === task.id && r.arm === arm)) { console.log('skip (done)', tag); continue; }
    console.log(new Date().toISOString(), 'START', tag);
    const r = await runOne(task, arm); results.push(r); save();
    console.log(new Date().toISOString(), 'DONE', tag, r.hidden_tests_pass ? 'PASS' : 'FAIL', '$' + (r.cost_usd || 0).toFixed(4), r.steps + ' steps', 'strong=' + r.strong_steps, r.error || '');
  }
  console.log('ALL DONE'); process.exit(0);
})().catch((e) => { console.error('BENCH CRASH', e.stack || e); process.exit(1); });
