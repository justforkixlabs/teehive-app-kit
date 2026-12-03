/**
 * Local development server for a frontend app. Plain Node (18 or later); Bun runs it too.
 *
 * Inside Designer, the app gets a short-lived token for the logged-in user from the page hosting
 * it. On your machine there is no Designer page, so this server serves the app's files and
 * forwards /api/v1 to Designer, adding your app credential on the way. The credential stays in
 * this process: the browser never sees it.
 *
 *   DESIGNER_URL=https://… DESIGNER_APP_TOKEN=tha_… node dev.mjs
 *   open http://localhost:5180
 */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const designer = process.env.DESIGNER_URL?.replace(/\/$/, '')
const token = process.env.DESIGNER_APP_TOKEN
if (!designer || !token) {
  console.error('Set DESIGNER_URL and DESIGNER_APP_TOKEN (ask a Designer admin for a credential)')
  process.exit(1)
}

const port = Number(process.env.PORT ?? 5180)
const root = fileURLToPath(new URL('.', import.meta.url))
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
}

async function readBody(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  return chunks.length ? Buffer.concat(chunks) : undefined
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname.startsWith('/api/v1/')) {
      const r = await fetch(`${designer}${url.pathname}${url.search}`, {
        method: req.method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(req.headers['content-type'] ? { 'Content-Type': req.headers['content-type'] } : {}),
        },
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await readBody(req),
      })
      res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') ?? 'application/json' })
      return res.end(Buffer.from(await r.arrayBuffer()))
    }
    const path = normalize(join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)))
    if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) { res.writeHead(404); return res.end('Not found') }
    const body = await readFile(path)
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' })
    res.end(body)
  } catch (e) {
    res.writeHead(e?.code === 'ENOENT' || e?.code === 'EISDIR' ? 404 : 500)
    res.end(e?.code === 'ENOENT' || e?.code === 'EISDIR' ? 'Not found' : String(e?.message ?? e))
  }
}).listen(port, () => console.log(`http://localhost:${port} → API at ${designer}/api/v1`))
