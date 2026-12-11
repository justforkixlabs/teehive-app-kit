/**
 * Typed client for Designer's Data API (/api/v1). Types come from spec/openapi.json.
 *
 * Credentials:
 * - In the browser, inside Designer: nothing to pass. Designer hands the app a short-lived token
 *   for the logged-in user (host.ts), carrying the permissions an admin approved for the app.
 * - A backend (server-side) app: Designer injects DESIGNER_APP_TOKEN into its environment on
 *   install. The client reads it; never hard-code a token or commit one.
 */
import type { components, paths } from './types'
import { hostToken, inDesigner } from './host'

type Schemas = components['schemas']
export type Caller = Schemas['Caller']
export type SalesOrder = Schemas['SalesOrder']
export type SalesOrderDetail = Schemas['SalesOrderDetail']
export type Estimate = Schemas['Estimate']
export type EstimateDetail = Schemas['EstimateDetail']
export type TransactionLine = Schemas['TransactionLine']
export type DesignProject = Schemas['DesignProject']
export type DesignProjectDetail = Schemas['DesignProjectDetail']
export type DesignItem = Schemas['DesignItem']
export type DesignRevision = Schemas['DesignRevision']
export type OrderDesignItem = Schemas['OrderDesignItem']
export type ThroughputDay = Schemas['ThroughputDay']
export type BlanksOrder = Schemas['BlanksOrder']
export type Page = Schemas['Page']
export type StateEntry = Schemas['StateEntry']
export type ProductionInputs = Schemas['ProductionInputs']
export type Item = Schemas['Item']
export interface StateValue<T = unknown> { value: T; updatedAt: string; updatedBy: string }

type Query<P extends keyof paths> = paths[P]['get'] extends { parameters: { query?: infer Q } } ? NonNullable<Q> : never
export type SalesOrderQuery = Query<'/salesorders'>
export type EstimateQuery = Query<'/estimates'>
export type DesignProjectQuery = Query<'/designprojects'>
export type ItemQuery = Query<'/items'>
/** Where an item answer came from: `netsuite` (current) or `cache` (faster, can be behind). */
export type ItemSource = 'netsuite' | 'cache'

export interface PageOf<T> { data: T[]; page: Page }
export interface ItemPage extends PageOf<Item> { source: ItemSource }

/** An error answer from the API: `status` is the HTTP status, `code` the API's error code. */
export class DesignerApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
    this.name = 'DesignerApiError'
  }
}

export interface ClientOptions {
  /** Default: `/api/v1` in the browser; `${DESIGNER_URL}/api/v1` on a server. */
  baseUrl?: string
  /** App credential (tha_…). Default: DESIGNER_APP_TOKEN on a server, none in the browser. */
  token?: string
  fetch?: typeof fetch
}

// process exists on servers (Node, Bun) only; no Node types needed in browser builds
const env = (name: string): string | undefined =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name]

export function createClient(options: ClientOptions = {}) {
  const inBrowser = typeof window !== 'undefined'
  const designerUrl = env('DESIGNER_URL')
  const baseUrl = (options.baseUrl ?? (inBrowser ? '/api/v1' : designerUrl ? `${designerUrl.replace(/\/$/, '')}/api/v1` : ''))
  if (!baseUrl) throw new Error('Set DESIGNER_URL, or pass baseUrl')
  const fixedToken = options.token ?? env('DESIGNER_APP_TOKEN')
  // inside Designer's app frame: the user's token from the hosting page (renewed as needed)
  const fromHost = !fixedToken && inBrowser && inDesigner()
  const doFetch = options.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init))

  async function send<T>(method: string, path: string, query?: object, body?: unknown, retried = false): Promise<T> {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(query ?? {})) {
      if (v !== undefined && v !== null && v !== '') qs.set(k, Array.isArray(v) ? v.join(',') : String(v))
    }
    const url = `${baseUrl}${path}${qs.size ? `?${qs}` : ''}`
    const token = fixedToken ?? (fromHost ? await hostToken(retried) : undefined)
    const res = await doFetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: token ? 'omit' : 'same-origin',
    })
    // an expired or withdrawn host token: ask Designer for a new one, once
    if (res.status === 401 && fromHost && !retried) return send<T>(method, path, query, body, true)
    const json = await res.json().catch(() => null) as { data?: unknown; error?: string; code?: string } | null
    if (!res.ok || !json) {
      throw new DesignerApiError(res.status, json?.code ?? 'HTTP_ERROR', json?.error ?? `${res.status} ${res.statusText}`)
    }
    return json as T
  }
  const get = <T>(path: string, query?: object) => send<T>('GET', path, query)
  const one = async <T>(path: string) => (await get<{ data: T }>(path)).data
  const id = (n: number) => encodeURIComponent(String(n))

  /** Every record of a list, page by page (500 a request). */
  async function* all<T, Q extends { limit?: number; offset?: number }>(
    list: (q: Q) => Promise<PageOf<T>>, query: Q,
  ): AsyncGenerator<T> {
    let offset = query.offset ?? 0
    for (;;) {
      const page = await list({ ...query, limit: 500, offset })
      yield* page.data
      if (!page.page.hasmore) return
      offset += page.data.length
    }
  }

  const salesorders = {
    list: (q: SalesOrderQuery = {}) => get<PageOf<SalesOrder>>('/salesorders', q),
    get: (internalid: number) => one<SalesOrderDetail>(`/salesorders/${id(internalid)}`),
    items: (internalid: number) => one<TransactionLine[]>(`/salesorders/${id(internalid)}/items`),
    all: (q: SalesOrderQuery = {}) => all(salesorders.list, q),
  }
  const estimates = {
    list: (q: EstimateQuery = {}) => get<PageOf<Estimate>>('/estimates', q),
    get: (internalid: number) => one<EstimateDetail>(`/estimates/${id(internalid)}`),
    items: (internalid: number) => one<TransactionLine[]>(`/estimates/${id(internalid)}/items`),
    all: (q: EstimateQuery = {}) => all(estimates.list, q),
  }
  const designprojects = {
    list: (q: DesignProjectQuery = {}) => get<PageOf<DesignProject>>('/designprojects', q),
    get: (internalid: number) => one<DesignProjectDetail>(`/designprojects/${id(internalid)}`),
    items: (internalid: number) => one<DesignItem[]>(`/designprojects/${id(internalid)}/items`),
    revisions: (internalid: number, itemid: number) =>
      one<DesignRevision[]>(`/designprojects/${id(internalid)}/items/${id(itemid)}/revisions`),
    all: (q: DesignProjectQuery = {}) => all(designprojects.list, q),
  }

  /**
   * Items. NetSuite answers by default; pass `source: 'cache'` for a faster answer that can miss
   * recent changes (fine for type-ahead, not for acting on the result).
   */
  const items = {
    list: (q: ItemQuery) => get<ItemPage>('/items', q),
    get: async (internalid: number, source: ItemSource = 'netsuite') =>
      (await get<{ data: Item; source: ItemSource }>(`/items/${id(internalid)}`, { source })).data,
    all: (q: ItemQuery) => all(items.list, q),
    /** Exactly these items, active or not, in id order (200 a request). Missing ids are simply absent. */
    byIds: (ids: number[], source: ItemSource = 'netsuite') =>
      batched([...new Set(ids)], 200, (chunk) => ({ ids: chunk.join(','), status: 'any', source })),
    /** Active items with these UPCs (100 a request). Two items sharing a UPC both come back. */
    byUpc: (upcs: string[], source: ItemSource = 'netsuite') =>
      batched([...new Set(upcs)], 100, (chunk) => ({ upc: chunk.join(','), source })),
  }
  async function batched<V>(values: V[], size: number, query: (chunk: V[]) => ItemQuery): Promise<Item[]> {
    const out: Item[] = []
    for (let i = 0; i < values.length; i += size) {
      for await (const item of all(items.list, query(values.slice(i, i + size)))) out.push(item)
    }
    return out
  }

  /** Design items for sales orders, from the projects created from each order's estimate (≤ 200 a call). */
  async function designitemsFor(salesorders: number[]): Promise<OrderDesignItem[]> {
    const out: OrderDesignItem[] = []
    const ids = [...new Set(salesorders)]
    for (let i = 0; i < ids.length; i += 200) {
      out.push(...await one<OrderDesignItem[]>(`/designitems?salesorder=${ids.slice(i, i + 200).join(',')}`))
    }
    return out
  }

  const production = {
    /** Invoiced pieces and dollars per day and production type, since `from` (≤ 180 days back). */
    throughput: (from: string) => one<ThroughputDay[]>(`/production/throughput?from=${encodeURIComponent(from)}`),
    /** Open sales orders waiting on blanks, and whether those items are on an open purchase order. */
    blanks: () => one<BlanksOrder[]>('/production/blanks'),
    /**
     * Everything a planning board needs about open orders in one read (refreshed every minute):
     * orders with stage and dates, design items, ink specs, artwork inks/stitches, blanks, throughput.
     * Proof links in it are signed for this app and expire in 60 minutes.
     */
    inputs: () => one<ProductionInputs>('/production/inputs'),
  }

  /**
   * The app's own saved data, shared by all its users (e.g. a board's pins and notes): JSON values
   * of at most 256 KB, 200 keys per app. Reading needs no permission; writing needs `state:write`.
   */
  const state = {
    keys: () => one<StateEntry[]>('/state'),
    /** the value, or null if the key was never set */
    get: async <T = unknown>(key: string): Promise<StateValue<T> | null> => {
      try {
        return await one<StateValue<T>>(`/state/${encodeURIComponent(key)}`)
      } catch (e) {
        if (e instanceof DesignerApiError && e.status === 404) return null
        throw e
      }
    },
    /**
     * Store a value. Pass `ifUpdatedAt` (the version you read; null = the key must be new) when
     * several people edit the same key: a stale write then fails with a 409 CONFLICT instead of
     * overwriting someone else's change. Returns the new version.
     */
    put: async (key: string, value: unknown, ifUpdatedAt?: string | null) =>
      (await send<{ data: { key: string; updatedAt: string } }>('PUT', `/state/${encodeURIComponent(key)}`, undefined,
        ifUpdatedAt === undefined ? { value } : { value, ifUpdatedAt })).data.updatedAt,
    /**
     * Read, change and store a value, retrying when someone else changed it meanwhile.
     * `change` gets the current value (undefined if none) and returns the new one.
     */
    update: async <T>(key: string, change: (current: T | undefined) => T, tries = 4): Promise<T> => {
      for (let i = 0; ; i++) {
        const cur = await state.get<T>(key)
        const next = change(cur?.value)
        try {
          await state.put(key, next, cur?.updatedAt ?? null)
          return next
        } catch (e) {
          if (!(e instanceof DesignerApiError && e.status === 409) || i >= tries - 1) throw e
        }
      }
    },
    delete: async (key: string) => (await send<{ data: { deleted: boolean } }>('DELETE', `/state/${encodeURIComponent(key)}`)).data.deleted,
  }

  /**
   * Email a plain-text note to one of the app's notification lists. An admin defines the lists
   * and their recipients in Designer (Admin > Apps); the app only names one. Needs `notify:send`;
   * at most 20 an hour per app. Returns how many people it went to.
   */
  const notify = async (list: string, subject: string, text: string) =>
    (await send<{ data: { sent: number } }>('POST', '/notify', undefined, { list, subject, text })).data.sent

  return {
    /** Who the API sees: an app (token) or a user (in Designer), and its scopes. */
    me: () => one<Caller>('/me'),
    state,
    notify,
    salesorders,
    estimates,
    designprojects,
    designitems: designitemsFor,
    items,
    production,
  }
}

export type DesignerClient = ReturnType<typeof createClient>
