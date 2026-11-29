# Taskboard
Tiny zero-dependency todo app. `npm start` serves on PORT (default 3000), `npm test` runs tests.
- `src/server.js` — HTTP API (`createServer()` is exported for tests)
- `src/store.js` — in-memory todo store
- `src/slug.js` — slug helper used for todo URLs
- `src/time.js` — time helpers
- `public/index.html` — the UI
