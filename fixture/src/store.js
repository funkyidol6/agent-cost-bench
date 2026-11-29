const { slugify } = require('./slug');
let nextId = 1;
const todos = [];
function add(title) {
  const todo = { id: nextId++, title, slug: slugify(title), done: false, createdAt: new Date().toISOString() };
  todos.push(todo);
  return todo;
}
function all() { return todos.slice(); }
function reset() { todos.length = 0; nextId = 1; }
module.exports = { add, all, reset };
