# @teehive/app-kit

Everything needed to build an app that TeeHive Designer hosts:

| | |
|---|---|
| `src/` → `dist/` | Typed client for the Data API (`createClient()`), display helpers (`formatTranid`, `formatDate`, `formatMoney`) |
| `spec/openapi.json` | The API contract |
| `theme.css` | Designer's `--th-` theme tokens and a few base classes |
| `template/` | A working frontend app (open sales orders), its manifest, and a local dev server |
| `CLAUDE.md` | Rules and data notes for AI coding agents (and people) building an app |

Version **0.2** (Data API 0.4). Business data is read-only: sales orders (with production fields
and the line routing model), estimates (with lines), design projects (with items and revisions),
design items for orders, items (by SKU, name, UPC, matrix family or id), and production views
(throughput, blanks, planning inputs). Apps can also
keep their own state (`api.state`) and send notifications to lists an admin sets up (`api.notify`).

## Use

```ts
import { createClient, formatTranid } from '@teehive/app-kit'

const api = createClient()   // in Designer: nothing to pass; on your machine: see Credentials

const open = await api.salesorders.list({ status: 'B,D', from: '2026-11-01' })
for (const so of open.data) console.log(formatTranid('salesorder', so.tranid), so.customertext, so.total)

const order = await api.salesorders.get(open.data[0].internalid)   // with order.items
for await (const dp of api.designprojects.all({ status: 'open,1' })) { /* every open or active project */ }
const sizes = await api.items.list({ prefix: 'TEE100', matrix: 'child' })   // from NetSuite; source: 'cache' for type-ahead
```

Install it as a git dependency (`github:justforkixlabs/teehive-app-kit#v0.2.1`), or copy
`dist/index.js` and `theme.css` into your app.

## Credentials

| Where the code runs | Credential | How |
|---|---|---|
| Browser, inside Designer | a per-user app token from the hosting page | nothing to pass; the client asks Designer for it and renews it |
| Browser, on your machine | an app credential, held by `template/dev.mjs` | `DESIGNER_URL=… DESIGNER_APP_TOKEN=tha_… node template/dev.mjs` (Node 18+) |
| A backend app | an app credential | `DESIGNER_APP_TOKEN` in its environment (Designer injects it on install) |

App credentials (`tha_…`) are issued by a Designer admin. Never put one in browser code or in git.

## Publishing an app

Push your app to a GitHub branch. A Designer admin adds the repo and branch once, approves the
permissions your manifest asks for and chooses who sees it; after that, **Update** shows in
Designer whenever the branch is ahead. Designer serves the files as they are, so commit built
output if you use a bundler.
