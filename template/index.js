// src/host.ts
function inDesigner() {
  try {
    return typeof window !== "undefined" && window.parent !== window;
  } catch {
    return true;
  }
}
var current = null;
var pending = null;
var themeListeners = new Set;
function applyTheme(theme) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme.vars))
    root.style.setProperty(k, v);
  root.classList.toggle("dark", theme.mode === "dark");
  root.classList.toggle("light", theme.mode === "light");
}
if (typeof window !== "undefined") {
  window.addEventListener("message", (e) => {
    if (e.source !== window.parent)
      return;
    const msg = e.data;
    if (msg?.type === "teehive:theme" && msg.theme) {
      applyTheme(msg.theme);
      for (const fn of themeListeners)
        fn(msg.theme);
    }
  });
}
function ask() {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      window.removeEventListener("message", onReply);
      reject(new Error("Designer did not answer: open this app from Designer"));
    }, 1e4);
    function onReply(e) {
      if (e.source !== window.parent)
        return;
      const msg = e.data;
      if (msg?.type === "teehive:token") {
        clearTimeout(timer);
        window.removeEventListener("message", onReply);
        resolve(msg);
      } else if (msg?.type === "teehive:error") {
        clearTimeout(timer);
        window.removeEventListener("message", onReply);
        reject(new Error(msg.error || "Designer refused a token"));
      }
    }
    window.addEventListener("message", onReply);
    window.parent.postMessage({ type: "teehive:token" }, "*");
  });
}
async function hostToken(fresh = false) {
  if (!fresh && current && Date.parse(current.expiresAt) - Date.now() > 5 * 60000)
    return current.token;
  pending ??= ask().then((t) => {
    current = t;
    applyTheme(t.theme);
    return t;
  }).finally(() => {
    pending = null;
  });
  return (await pending).token;
}
function hostUser() {
  return current?.user ?? null;
}
function onThemeChange(fn) {
  themeListeners.add(fn);
  return () => themeListeners.delete(fn);
}
function navigate(path) {
  if (inDesigner())
    window.parent.postMessage({ type: "teehive:navigate", path }, "*");
}

// src/client.ts
class DesignerApiError extends Error {
  status;
  code;
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "DesignerApiError";
  }
}
var env = (name) => globalThis.process?.env?.[name];
function createClient(options = {}) {
  const inBrowser = typeof window !== "undefined";
  const designerUrl = env("DESIGNER_URL");
  const baseUrl = options.baseUrl ?? (inBrowser ? "/api/v1" : designerUrl ? `${designerUrl.replace(/\/$/, "")}/api/v1` : "");
  if (!baseUrl)
    throw new Error("Set DESIGNER_URL, or pass baseUrl");
  const fixedToken = options.token ?? env("DESIGNER_APP_TOKEN");
  const fromHost = !fixedToken && inBrowser && inDesigner();
  const doFetch = options.fetch ?? ((input, init) => fetch(input, init));
  async function send(method, path, query, body, retried = false) {
    const qs = new URLSearchParams;
    for (const [k, v] of Object.entries(query ?? {})) {
      if (v !== undefined && v !== null && v !== "")
        qs.set(k, Array.isArray(v) ? v.join(",") : String(v));
    }
    const url = `${baseUrl}${path}${qs.size ? `?${qs}` : ""}`;
    const token = fixedToken ?? (fromHost ? await hostToken(retried) : undefined);
    const res = await doFetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...body !== undefined ? { "Content-Type": "application/json" } : {},
        ...token ? { Authorization: `Bearer ${token}` } : {}
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: token ? "omit" : "same-origin"
    });
    if (res.status === 401 && fromHost && !retried)
      return send(method, path, query, body, true);
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) {
      throw new DesignerApiError(res.status, json?.code ?? "HTTP_ERROR", json?.error ?? `${res.status} ${res.statusText}`);
    }
    return json;
  }
  const get = (path, query) => send("GET", path, query);
  const one = async (path) => (await get(path)).data;
  const id = (n) => encodeURIComponent(String(n));
  async function* all(list, query) {
    let offset = query.offset ?? 0;
    for (;; ) {
      const page = await list({ ...query, limit: 500, offset });
      yield* page.data;
      if (!page.page.hasmore)
        return;
      offset += page.data.length;
    }
  }
  const salesorders = {
    list: (q = {}) => get("/salesorders", q),
    get: (internalid) => one(`/salesorders/${id(internalid)}`),
    items: (internalid) => one(`/salesorders/${id(internalid)}/items`),
    all: (q = {}) => all(salesorders.list, q)
  };
  const estimates = {
    list: (q = {}) => get("/estimates", q),
    get: (internalid) => one(`/estimates/${id(internalid)}`),
    items: (internalid) => one(`/estimates/${id(internalid)}/items`),
    all: (q = {}) => all(estimates.list, q)
  };
  const designprojects = {
    list: (q = {}) => get("/designprojects", q),
    get: (internalid) => one(`/designprojects/${id(internalid)}`),
    items: (internalid) => one(`/designprojects/${id(internalid)}/items`),
    revisions: (internalid, itemid) => one(`/designprojects/${id(internalid)}/items/${id(itemid)}/revisions`),
    all: (q = {}) => all(designprojects.list, q)
  };
  const items = {
    list: (q) => get("/items", q),
    get: async (internalid, source = "netsuite") => (await get(`/items/${id(internalid)}`, { source })).data,
    all: (q) => all(items.list, q),
    byIds: (ids, source = "netsuite") => batched([...new Set(ids)], 200, (chunk) => ({ ids: chunk.join(","), status: "any", source })),
    byUpc: (upcs, source = "netsuite") => batched([...new Set(upcs)], 100, (chunk) => ({ upc: chunk.join(","), source }))
  };
  async function batched(values, size, query) {
    const out = [];
    for (let i = 0;i < values.length; i += size) {
      for await (const item of all(items.list, query(values.slice(i, i + size))))
        out.push(item);
    }
    return out;
  }
  async function designitemsFor(salesorders) {
    const out = [];
    const ids = [...new Set(salesorders)];
    for (let i = 0;i < ids.length; i += 200) {
      out.push(...await one(`/designitems?salesorder=${ids.slice(i, i + 200).join(",")}`));
    }
    return out;
  }
  const production = {
    throughput: (from) => one(`/production/throughput?from=${encodeURIComponent(from)}`),
    blanks: () => one("/production/blanks"),
    inputs: () => one("/production/inputs")
  };
  const state = {
    keys: () => one("/state"),
    get: async (key) => {
      try {
        return await one(`/state/${encodeURIComponent(key)}`);
      } catch (e) {
        if (e instanceof DesignerApiError && e.status === 404)
          return null;
        throw e;
      }
    },
    put: async (key, value, ifUpdatedAt) => (await send("PUT", `/state/${encodeURIComponent(key)}`, undefined, ifUpdatedAt === undefined ? { value } : { value, ifUpdatedAt })).data.updatedAt,
    update: async (key, change, tries = 4) => {
      for (let i = 0;; i++) {
        const cur = await state.get(key);
        const next = change(cur?.value);
        try {
          await state.put(key, next, cur?.updatedAt ?? null);
          return next;
        } catch (e) {
          if (!(e instanceof DesignerApiError && e.status === 409) || i >= tries - 1)
            throw e;
        }
      }
    },
    delete: async (key) => (await send("DELETE", `/state/${encodeURIComponent(key)}`)).data.deleted
  };
  const notify = async (list, subject, text) => (await send("POST", "/notify", undefined, { list, subject, text })).data.sent;
  return {
    me: () => one("/me"),
    state,
    notify,
    salesorders,
    estimates,
    designprojects,
    designitems: designitemsFor,
    items,
    production
  };
}
// src/format.ts
var PREFIX = { salesorder: "SO", estimate: "EST", invoice: "INV" };
function formatTranid(type, tranid) {
  if (!tranid)
    return "—";
  return /[a-z]/i.test(tranid) ? tranid : `${PREFIX[type]}${tranid}`;
}
function formatDate(value) {
  if (!value)
    return "—";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d)
    return value;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
function formatMoney(value) {
  if (value === null || value === undefined)
    return "—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
export {
  DesignerApiError,
  applyTheme,
  createClient,
  formatDate,
  formatMoney,
  formatTranid,
  hostToken,
  hostUser,
  inDesigner,
  navigate,
  onThemeChange
};
