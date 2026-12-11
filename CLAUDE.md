# Building a TeeHive app

You are helping someone build a small app that runs inside **Designer**, TeeHive's internal
platform. Read this before writing code. It applies to every app built with `@teehive/app-kit`.

## The rules

1. **Data comes only from Designer's Data API** (`/api/v1`), through this kit's client
   (`createClient()`). Never connect to any other TeeHive system directly, and never ask the
   user for database or system credentials.
2. **Business data is read-only.** If the app needs to change something (an order, a project),
   stop and say so: such changes go through Designer, not around it. The only writes an app
   makes are its own state (rule 7) and notifications (rule 8).
3. **No tokens in your code.** Inside Designer the app runs in a sandboxed frame; `createClient()`
   gets a short-lived token for the logged-in user from Designer by itself, carrying only the
   permissions an admin approved for the app. For local development, `template/dev.mjs` adds an
   app credential server-side. Never put a `tha_…` token in HTML, JS, a URL, or a committed file.
   A backend app reads `DESIGNER_APP_TOKEN` from its environment; Designer injects it.
4. **Use the field names the API returns.** They are the contract (`spec/openapi.json`). Don't
   invent or rename fields; if something is missing, say which field is needed and why.
5. **Look like Designer.** Link `theme.css` and use its `--th-` variables and `th-` classes.
   Never hard-code colours: users pick themes (dark, light, others).
6. **No build step on the server.** Designer copies the app's files from its tracked branch and
   never runs `npm install` or a build. Plain HTML/CSS/JS works as is; if you use a bundler,
   commit the built output.
7. **App state goes in `api.state`.** Notes, overrides, settings shared by the app's users:
   `api.state.get/put/delete(key)` (JSON, ≤ 256 KB a key, 200 keys; writing needs the
   `state:write` permission). It is the app's own data, never TeeHive's records. Browser storage
   (localStorage, cookies, IndexedDB) **does not work inside Designer**: the sandboxed frame has
   none. Keep per-user conveniences in memory, or in `api.state` under a key with the user's name.
8. **Notifications go through `api.notify(list, subject, text)`.** The app names a list; an admin
   defines its recipients in Designer (Admin > Apps). Plain text only, at most 20 an hour; needs
   `notify:send`. Never email, text or post anywhere directly.
9. **Ask for permissions in the manifest.** `teehive-app.json` → `permissions`: `data:read`,
   `state:write`, `notify:send`. Nothing is granted until an admin approves it.

## The data

Read `spec/openapi.json` (or the types in `src/types.ts`) for every field. The essentials:

| Resource | Client | Key facts |
|---|---|---|
| Sales orders | `api.salesorders.list/get/items/all` | `status` codes: A Pending Approval, B Pending Fulfillment, C Cancelled, D Partially Fulfilled, E Pending Billing/Partially Fulfilled, F Pending Billing, G Billed, H Closed. `estimate` = the estimate it came from |
| Estimates | `api.estimates.list/get/items/all` | `status`: A Open, B Processed, C Closed, X Expired, V Voided |
| Design projects | `api.designprojects.list/get/items/revisions/all` | `status` 1 Active, 2 Cancelled, 3 Completed, null = Open. `itemstatus` summarises the items' design status (100 = Mixed) |
| Design items for orders | `api.designitems([soIds])` | items of the projects created from each order's estimate; `salesorder` on each |
| Items | `api.items.list/get/all/byIds/byUpc` | find by SKU text (`q`), SKU start (`prefix`), matrix parent, ids or UPC; `subsidiary`, `type`, `matrix`, `status` filters. `itemid` is the SKU, not a key. Stock is held by matrix children and standalone items, never by parents |
| Production | `api.production.throughput(from)`, `.blanks()`, `.inputs()` | invoiced pieces and dollars per day and production type; open orders waiting on blanks; everything a planning board needs in one read (proof links in it expire after an hour) |

- **`internalid` is the key** everywhere. References to other records are their `internalid`
  under a plain name (`customer`, `salesrep`, `estimate`), with a `…text` label beside some.
- **`tranid` is the document number, not a key**, and can be null for a few hours after a
  record is created. Display it with `formatTranid('salesorder', so.tranid)` → "SO1640257".
- **Dates** are `YYYY-MM-DD`; timestamps are `YYYY-MM-DDTHH:mm:ss` in account time with no
  offset. Don't convert time zones; `formatDate()` shows them as they are.
- **Lists are paged**: `{ data, page: { limit, offset, hasmore } }`, at most 500 per request.
  Use `.all()` to iterate everything, but filter first (status, dates, customer): don't pull
  thousands of records to filter in the browser.
- **Line quantities are positive.** Backordered > 0 means "waiting on blanks".
- **Production stage.** Each sales order has a `stage` (Design, Receiving, Screen Print…) and
  each line a `routingstep` with its `workcenter`. Most lines have no step of their own yet: when `stepderived` is true the step was inferred from the
  order's `stage`, and many lines have none (no routing steps). Group by the order's `stage`
  for now; don't write anything that depends on every line having a step.
- **Some sales order fields are read live** (stage, dates, urgent, totals). A list of 200 takes
  a couple of seconds uncached; poll every few minutes, not every few seconds.
- **Items come from NetSuite unless you ask for the cache.** `source: 'cache'` answers about ten
  times faster but can be behind (new items missing, inactive ones still active, renamed SKUs).
  Use it for type-ahead; read from NetSuite (the default) before printing, counting or saving
  anything based on the answer. Every item response says which `source` answered.
- **Errors** throw `DesignerApiError` with `status` and `code` (`RATE_LIMITED` at 60 requests a
  minute per user or app; cache what you can).

## Starting an app

1. Copy `template/` into the new repo, plus `theme.css` and `dist/index.js` from this kit.
2. Edit `teehive-app.json`: `slug` (lowercase, dashes), `name`, `kind` (`frontend`),
   `permissions` (`data:read`, or `items:read` for an app that only needs the item catalog, plus `state:write` / `notify:send` if used), and optionally
   `serve`: the folders and files Designer may serve (everything else in the repo stays private).
3. Develop with `node dev.mjs` (Node 18 or later; see the file for the two environment variables).
4. Push to the branch Designer tracks. An admin installs it once; after that **Update** in
   Admin shows when the branch is ahead.

## When you're unsure

Ask the user rather than guess, especially about what a status or field means for the
business. If a field you need is missing, ask the Designer team to add it instead of working
around it.
