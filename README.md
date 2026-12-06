# ProGineer Office Supply Management System

Week 10 - Daily Task 1. Built with TypeScript (strict mode), HTML, CSS and Bootstrap 5. No frameworks.

## Run it

```
npm install
npm start
```

Then open http://localhost:3000

`npm start` compiles the TypeScript (`src/` -> `dist/`) and starts the small backend.

## Features

- List of supplies (name, category, quantity, unit, minimum quantity)
- Add, edit and delete items
- Increase / decrease quantity with the + and - buttons
- Search by name and filter by category
- Low-stock indicator and a "Needs restock" filter

## Folder structure

- `src/types.ts` - interfaces and type aliases
- `src/helpers.ts` - filter and type-guard functions
- `src/api.ts` - fetch calls to the backend
- `src/ui.ts` - everything that touches the page
- `src/main.ts` - starts the app and handles events
- `server/` - simple Node backend (CRUD) with `db.json` as storage
