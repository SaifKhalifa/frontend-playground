# Palestinian Automotive Showroom Management System (TypeScript Edition)

Week 10 - Weekly Task. Built with TypeScript (strict mode), HTML, CSS and Bootstrap 5. No frameworks.

## Run it

```
npm install
npm start
```

Then open http://localhost:3000

`npm start` compiles the TypeScript (`src/` -> `dist/`) and starts the small backend.

## Features

- Dashboard with totals: total, available, reserved, sold
- Vehicle cards: brand, model, year, price, color, transmission, fuel type, status, image
- Add, edit, delete and view details (pop-up windows)
- Change the status from the details pop-up
- Search by brand/model, filter by brand/status/price range, sort by price/year
- Loading spinner, error message with "Try again", and form validation

Vehicles without an image URL show a grey "No image" picture.

## TypeScript topics used

| Topic | Where |
| --- | --- |
| Interfaces, type aliases, optional / readonly properties, nested objects | `types.ts` (`Vehicle`, `VehicleSpecs`) |
| Union and literal types | `Brand`, `VehicleStatus`, `SortOption` |
| Utility types `Partial`, `Pick`, `Omit`, `Record`, `Readonly` | `types.ts` |
| `keyof` | `SortField` in `types.ts` |
| Type guards and narrowing | `guards.ts` |
| Discriminated unions | `ApiResponse<T>`, `ViewState`, `FormResult` |
| Exhaustive checking with `never` | `assertNever` in `guards.ts`, used in `statusColor` and `renderState` |
| Generics | `requestAs<T>` in `api.ts`, `sortByNumber` in `vehicleUtils.ts`, `handleResult<T>` in `main.ts` |
| Callbacks | `handleResult`, array `filter` / `map`, type guard passed to `requestAs` |
| Type-safe DOM | `getEl(id, HTMLInputElement)` in `dom.ts` |

## Folder structure

- `src/types.ts` - all types and constants
- `src/guards.ts` - type guards and `assertNever`
- `src/api.ts` - typed API service (fetch)
- `src/vehicleUtils.ts` - filter, sort and totals functions
- `src/dom.ts` - type-safe element lookup
- `src/views.ts` - drawing the page and reading the form
- `src/main.ts` - app state and events
- `server/` - simple Node backend (CRUD) with `db.json` as storage
