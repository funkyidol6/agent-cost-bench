// Turns a todo title into a URL slug.
function slugify(title) {
  return String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-');
}
module.exports = { slugify };
