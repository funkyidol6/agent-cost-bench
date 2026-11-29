const test = require('node:test'); const assert = require('assert'); const fs = require('fs');
test('dark mode toggle', () => {
  const html = fs.readFileSync(process.env.WS + '/public/index.html', 'utf8');
  assert.match(html, /<button[^>]*id=["']theme-toggle["']/);
  assert.match(html, /classList\.toggle\(\s*['"]dark['"]/);
  assert.match(html, /localStorage\.(setItem|getItem)/);
  assert.match(html, /body\.dark|\.dark\s*\{|\.dark\s+/);
  assert.match(html, /<ul id="list">/);
});
