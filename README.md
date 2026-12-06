# ProGineer Resume Tracking System

Week 10 - Daily Task 2. Built with TypeScript (strict mode), HTML, CSS and Bootstrap 5. No frameworks.

## Run it

```
npm install
npm start
```

Then open http://localhost:3000

`npm start` compiles the TypeScript (`src/` -> `dist/`) and starts the small backend.

## Features

- Candidates table (name, email, phone, position, application date, status)
- Add, edit, delete and view candidate details
- Change status: Submitted, UnderReview, Interview, Accepted, Rejected
- Search by name, filter by position and status, sort by application date

## TypeScript topics used

- Interfaces and type aliases (`Candidate`, `Status`)
- Union types and narrowing (`parseId`, `isStatus`)
- Discriminated union (`ApiResponse<T>` with `success: true | false`)
- Generics (`request<T>`, `countBy<T>`)
- Utility types (`Partial`, `Pick`, `Omit`, `Record`)
- Callbacks (`filter`, `map`, `countBy` key function)

## Folder structure

- `src/types.ts` - interfaces, type aliases, API response types
- `src/helpers.ts` - filter, sort and type-guard functions
- `src/api.ts` - typed fetch calls to the backend
- `src/ui.ts` - everything that touches the page
- `src/main.ts` - starts the app and handles events
- `server/` - simple Node backend (CRUD + status endpoint) with `db.json` as storage
