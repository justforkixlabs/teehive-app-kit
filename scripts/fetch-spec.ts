export {}

/**
 * Refresh spec/openapi.json from a running Designer (the spec is public: no token needed).
 *   DESIGNER_URL=https://designer.example.com bun run spec && bun run generate
 */
const base = (process.env.DESIGNER_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const res = await fetch(`${base}/api/v1/openapi.json`)
if (!res.ok) throw new Error(`${res.status} ${res.statusText} from ${base}/api/v1/openapi.json`)
const spec = await res.json() as { info?: { version?: string }; paths?: object }
await Bun.write('spec/openapi.json', `${JSON.stringify(spec, null, 2)}\n`)
console.log(`spec/openapi.json: API ${spec.info?.version}, ${Object.keys(spec.paths ?? {}).length} paths`)
