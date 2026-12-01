#!/usr/bin/env node
// Phase 0 conformance subset. The full suite is frozen and tagged in Phase 8.
const base = process.env.BASE_URL ?? 'http://localhost:8787'
const results = []

async function check(name, fn) {
  try {
    const detail = await fn()
    results.push({ name, pass: true, detail: detail ?? '' })
  } catch (error) {
    results.push({ name, pass: false, detail: error.message })
  }
}

async function get(path) {
  const response = await fetch(`${base}${path}`, { redirect: 'manual' })
  return { response, text: await response.text() }
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

await check('GET /health returns the contract shape', async () => {
  const { response, text } = await get('/health')
  assert(response.status === 200, `status ${response.status}`)
  assert(response.headers.get('cache-control') === 'no-store', 'missing no-store')
  assert(JSON.stringify(JSON.parse(text)) === JSON.stringify({
    status: 'ok',
    service: 'realestate',
    checks: { d1: 'ok' },
  }), `unexpected body: ${text}`)
})

await check('GET / serves crawler-visible English HTML', async () => {
  const { response, text } = await get('/')
  assert(response.status === 200, `status ${response.status}`)
  assert(text.includes('<h1'), 'no <h1> in initial HTML')
  assert(text.includes('Find your next home'), 'no catalog title in initial HTML')
})

await check('GET /ar/ serves RTL HTML', async () => {
  const { response, text } = await get('/ar/')
  assert(response.status === 200, `status ${response.status}`)
  assert(text.includes('<html lang="ar" dir="rtl">'), 'dir did not flip')
  assert(text.includes('اعثر على منزلك القادم'), 'no Arabic catalog title')
})

await check('unknown route returns an error code, not prose', async () => {
  const { response, text } = await get('/__conformance_missing__')
  assert(response.status === 404, `status ${response.status}`)
  assert(JSON.parse(text).error.code === 'not_found', `unexpected body: ${text}`)
})

let failed = 0
for (const result of results) {
  if (!result.pass) failed += 1
  console.log(`${result.pass ? 'PASS' : 'FAIL'}  ${result.name}${result.detail ? ` — ${result.detail}` : ''}`)
}
console.log(`conformance: ${results.length - failed}/${results.length} passed (${base})`)
process.exit(failed ? 1 : 0)
