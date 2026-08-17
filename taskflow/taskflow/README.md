# TaskFlow — Sprint Task Board

A responsive team task dashboard built with **vanilla HTML, CSS and JavaScript** — no frameworks, no build step. Open `index.html` and it runs.

## Live features

- **Kanban board** — To Do / In Progress / Done columns with native drag-and-drop
- **Full CRUD** — add, edit, and delete tasks through a modal form
- **Live search & priority filter** across all columns
- **Dashboard stats** — total, in-progress, completed, and overdue task counts
- **Per-column progress rings** rendered with animated inline SVG
- **Dark / light theme toggle**
- **Export / Import** — save the board as JSON and reload it later
- **Fully responsive** — sidebar collapses to a top bar on mobile
- **Accessible** — visible focus states, keyboard-dismissible modal (`Esc`), semantic labels

## Why this project

It's a compact but realistic slice of a real internal tool (the kind of sprint/task tracker used on client engagements), built to show:

- Clean DOM manipulation without a framework
- State management patterns (a single source of truth, re-rendered declaratively)
- Native drag-and-drop API usage
- CSS custom properties for theming (light/dark from one token set)
- Responsive, mobile-first layout with CSS Grid and Flexbox
- Attention to small UX details (empty states, overdue highlighting, toasts)

## Run it

No install needed — just open `index.html` in a browser. Or serve it locally:

```bash
npx serve .
# or
python3 -m http.server 8000
```

## Project structure

```
taskflow/
├── index.html    # markup
├── style.css     # design tokens + layout + components
├── script.js     # state, rendering, drag-and-drop, CRUD
└── README.md
```

## Notes on persistence

Task data currently lives in memory for the session (by design, so the demo works identically anywhere it's opened, including sandboxed previews). To persist across page reloads once you deploy this yourself, add a couple of `localStorage.setItem` / `getItem` calls around the `tasks` array in `script.js` — the state shape is already a plain JSON-serializable array, so it's a small change. The **Export/Import** buttons are a stopgap that let you save and reload a board right now without that step.

## Ideas to extend it

- Persist tasks with `localStorage` or a small backend (Node/Express + SQLite)
- Multi-user boards with WebSocket sync
- Due-date reminders via the Notifications API
- Unit tests for the filtering/state logic with Jest
