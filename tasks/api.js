const store = require(process.env.WS + '/src/store');
const { createServer } = require(process.env.WS + '/src/server');
async function withServer(fn) {
  store.reset && store.reset();
  const s = createServer(); await new Promise((r) => s.listen(0, r));
  const base = 'http://127.0.0.1:' + s.address().port;
  try { await fn(base); } finally { s.close(); }
}
const post = (b, body) => fetch(b + '/api/todos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
module.exports = { withServer, post };
