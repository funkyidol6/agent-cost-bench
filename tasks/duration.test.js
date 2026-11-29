const test = require('node:test'); const assert = require('assert');
const { parseDuration, formatSeconds } = require(process.env.WS + '/src/time');
test('parseDuration', () => {
  assert.strictEqual(parseDuration('1h30m'), 5400); assert.strictEqual(parseDuration('45s'), 45); assert.strictEqual(parseDuration('2h'), 7200);
  assert.strictEqual(parseDuration('1h 5m 10s'), 3910); assert.strictEqual(parseDuration('90m'), 5400);
  for (const bad of ['', 'abc', '5x', '1h-2m']) assert.throws(() => parseDuration(bad), bad);
  for (const n of [0, 59, 3600, 5400, 3910]) assert.strictEqual(parseDuration(formatSeconds(n)), n);
});
