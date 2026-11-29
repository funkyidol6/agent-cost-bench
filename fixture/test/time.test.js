const test = require('node:test'); const assert = require('assert');
const { formatSeconds } = require('../src/time');
test('formatSeconds', () => { assert.strictEqual(formatSeconds(5400), '1h30m'); assert.strictEqual(formatSeconds(0), '0s'); });
