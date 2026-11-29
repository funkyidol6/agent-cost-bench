const test = require('node:test'); const assert = require('assert'); const { withServer, post } = require('./api');
test('validation', () => withServer(async (b) => {
  for (const body of [{}, { title: '' }, { title: '   ' }, { title: 'x'.repeat(201) }, { title: 42 }]) {
    const r = await post(b, body); assert.strictEqual(r.status, 400, JSON.stringify(body)); const j = await r.json(); assert.ok(typeof j.error === 'string' && j.error.length > 0);
  }
  const bad = await fetch(b + '/api/todos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{not json' });
  assert.strictEqual(bad.status, 400);
  const ok = await post(b, { title: 'Valid one' }); assert.strictEqual(ok.status, 201);
  const okj = await ok.json(); assert.strictEqual(okj.title, 'Valid one');
}));
