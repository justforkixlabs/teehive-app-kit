import { describe, expect, test } from 'bun:test'
import { DesignerApiError, createClient } from './client'
import { formatDate, formatMoney, formatTranid } from './format'

function fakeFetch(routes: Record<string, { status?: number; body: unknown }>) {
  const calls: { url: string; init?: RequestInit }[] = []
  const f = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init })
    const path = url.replace('https://designer.test/api/v1', '')
    const r = routes[path] ?? { status: 404, body: { error: 'Not found', code: 'NOT_FOUND' } }
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200 })
  }) as unknown as typeof fetch
  return { f, calls }
}

describe('client', () => {
  test('sends the token, builds the query, unwraps data', async () => {
    const { f, calls } = fakeFetch({
      '/salesorders?status=B%2CD&limit=2': { body: { data: [{ internalid: 1 }], page: { limit: 2, offset: 0, hasmore: false } } },
      '/salesorders/1': { body: { data: { internalid: 1, items: [] } } },
    })
    const api = createClient({ baseUrl: 'https://designer.test/api/v1', token: 'tha_x', fetch: f })
    const page = await api.salesorders.list({ status: 'B,D', limit: 2 })
    expect(page.data[0]?.internalid).toBe(1)
    const so = await api.salesorders.get(1)
    expect(so.internalid).toBe(1)
    expect((calls[0]?.init?.headers as Record<string, string>).Authorization).toBe('Bearer tha_x')
  })

  test('errors carry status and code', async () => {
    const { f } = fakeFetch({})
    const api = createClient({ baseUrl: 'https://designer.test/api/v1', token: 'tha_x', fetch: f })
    const err = await api.estimates.get(9).catch((e) => e)
    expect(err).toBeInstanceOf(DesignerApiError)
    expect(err.status).toBe(404)
    expect(err.code).toBe('NOT_FOUND')
  })

  test('all() follows pages', async () => {
    const { f } = fakeFetch({
      '/designprojects?limit=500&offset=0': { body: { data: [{ internalid: 1 }, { internalid: 2 }], page: { limit: 500, offset: 0, hasmore: true } } },
      '/designprojects?limit=500&offset=2': { body: { data: [{ internalid: 3 }], page: { limit: 500, offset: 2, hasmore: false } } },
    })
    const api = createClient({ baseUrl: 'https://designer.test/api/v1', token: 'tha_x', fetch: f })
    const ids: number[] = []
    for await (const dp of api.designprojects.all()) ids.push(dp.internalid)
    expect(ids).toEqual([1, 2, 3])
  })
  test('designitems splits large batches; production views unwrap', async () => {
    const ids = Array.from({ length: 250 }, (_, i) => i + 1)
    const { f, calls } = fakeFetch({
      [`/designitems?salesorder=${ids.slice(0, 200).join(',')}`]: { body: { data: [{ internalid: 10, salesorder: 1 }] } },
      [`/designitems?salesorder=${ids.slice(200).join(',')}`]: { body: { data: [{ internalid: 11, salesorder: 201 }] } },
      '/production/blanks': { body: { data: [{ salesorder: 5, backorderedlines: 2, onpo: 0, expected: null, ponumber: null }] } },
      '/production/throughput?from=2026-11-01': { body: { data: [] } },
    })
    const api = createClient({ baseUrl: 'https://designer.test/api/v1', token: 'tha_x', fetch: f })
    const items = await api.designitems([...ids, 1]) // duplicates dropped
    expect(items.map((i) => i.internalid)).toEqual([10, 11])
    expect(calls.length).toBe(2)
    expect((await api.production.blanks())[0]?.backorderedlines).toBe(2)
    expect(await api.production.throughput('2026-11-01')).toEqual([])
  })
})

describe('format', () => {
  test('tranid', () => {
    expect(formatTranid('salesorder', '1640257')).toBe('SO1640257')
    expect(formatTranid('estimate', 'Q-104')).toBe('Q-104')
    expect(formatTranid('estimate', null)).toBe('—')
  })
  test('date and money', () => {
    expect(formatDate('2026-11-30T23:30:00')).toBe('Nov 30, 2026')
    expect(formatMoney(1234.5)).toBe('$1,234.50')
  })
})
