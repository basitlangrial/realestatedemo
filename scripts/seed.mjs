#!/usr/bin/env node
// Phase 0: validate the deterministic seed artifacts and print a stable digest.
// Phase 1 adds the real D1/R2 writer. Passwords stay plaintext in JSON and are
// hashed at seed time, per AGENTS.md.
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const seedDir = join(fileURLToPath(new URL('..', import.meta.url)), 'spec', 'seed')
const names = (await readdir(seedDir)).filter((name) => name.endsWith('.json')).sort()
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
const errors = []
const digestInput = []

for (const name of names) {
  const parsed = JSON.parse(await readFile(join(seedDir, name), 'utf8'))
  digestInput.push([name, canonical(parsed)])
  const rows = Array.isArray(parsed) ? parsed : [parsed]
  const ids = new Set()

  for (const [index, row] of rows.entries()) {
    const where = `${name}[${index}]`
    if (!Number.isInteger(row.id)) errors.push(`${where}: id must be an integer`)
    if (ids.has(row.id)) errors.push(`${where}: duplicate id ${row.id}`)
    ids.add(row.id)
    for (const key of ['created_at', 'updated_at']) {
      if (row[key] !== undefined && !ISO.test(row[key])) errors.push(`${where}.${key}: not UTC ISO-8601`)
    }
    if (row.slug !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug)) {
      errors.push(`${where}.slug: not deterministic ASCII`)
    }
    if (row.content_lang !== undefined && typeof row.content_lang !== 'string') {
      errors.push(`${where}.content_lang: must be a locale string`)
    }
    for (const key of ['price', 'area_value', 'views_count', 'sort_order', 'count']) {
      if (row[key] !== undefined && !Number.isInteger(row[key])) errors.push(`${where}.${key}: must be an integer`)
    }
    if (row.password !== undefined && typeof row.password !== 'string') {
      errors.push(`${where}.password: dev password must be plaintext in seed JSON`)
    }
  }
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]))
  }
  return value
}

if (errors.length) {
  console.error(`seed: ${errors.length} problem(s)`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

const digest = createHash('sha256').update(JSON.stringify(digestInput)).digest('hex')
console.log(`seed: OK (${names.length} files, ${digest})`)
