const test = require('node:test'); const assert = require('assert');
const { slugify } = require(process.env.WS + '/src/slug');
test('slug cases', () => {
  assert.strictEqual(slugify('Hello   World!!'), 'hello-world');
  assert.strictEqual(slugify('  Buy milk  '), 'buy-milk');
  assert.strictEqual(slugify('a--b__c'), 'a-b-c');
  assert.strictEqual(slugify('Ship v2.0 today'), 'ship-v2-0-today');
  assert.strictEqual(slugify('!!!'), '');
});
