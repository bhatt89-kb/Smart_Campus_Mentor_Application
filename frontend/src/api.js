const BASE = '/api'

export async function askQuestion({ query, doc_type, department, year, history }) {
  const res = await fetch(`${BASE}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, doc_type, department, year, history }),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function sendFeedback(record_id, feedback) {
  await fetch(`${BASE}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ record_id, feedback }),
  })
}

export async function getAnalytics() {
  const res = await fetch(`${BASE}/analytics`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function clearAnalytics() {
  await fetch(`${BASE}/analytics`, { method: 'DELETE' })
}

export async function uploadPDF(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/upload`, { method: 'POST', body: form })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}
