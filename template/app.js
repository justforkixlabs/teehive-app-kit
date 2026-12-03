// A frontend-only app. Inside Designer, createClient() gets the user's token from the hosting page
// by itself; locally, template/dev.mjs adds an app credential server-side. No token in the code, ever.
import { createClient, formatDate, formatMoney, formatTranid, DesignerApiError } from './index.js'

const api = createClient()
const rows = document.getElementById('rows')

const cell = (text, cls) => {
  const td = document.createElement('td')
  td.textContent = text ?? '—'
  if (cls) td.className = cls
  return td
}

async function load() {
  try {
    const me = await api.me()
    document.getElementById('who').textContent = me.name

    // Pending Fulfillment and Partially Fulfilled, newest first
    const page = await api.salesorders.list({ status: 'B,D', limit: 100 })
    rows.replaceChildren(...page.data.map((so) => {
      const tr = document.createElement('tr')
      tr.append(
        cell(formatTranid('salesorder', so.tranid), 'th-nowrap'),
        cell(formatDate(so.trandate), 'th-nowrap'),
        cell(so.customertext),
        cell(so.jobname),
        cell(so.statustext, 'th-nowrap'),
        cell(formatMoney(so.total), 'th-num th-nowrap'),
      )
      return tr
    }))
    if (!page.data.length) rows.innerHTML = '<tr><td colspan="6" class="th-muted">No open orders</td></tr>'
    document.getElementById('more').textContent = page.page.hasmore ? 'Showing the 100 newest.' : ''
  } catch (err) {
    const msg = err instanceof DesignerApiError ? `${err.message} (${err.code})` : String(err)
    rows.innerHTML = ''
    const tr = document.createElement('tr')
    const td = cell(msg)
    td.colSpan = 6
    td.className = 'th-error'
    tr.append(td)
    rows.append(tr)
  }
}

load()
