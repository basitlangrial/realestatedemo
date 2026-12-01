#!/usr/bin/env node
// Produces a normalized, deterministic snapshot of spec/schema.sql for the
// Phase 1 schema-diff. Plumbing tables are excluded from comparison.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const base = fileURLToPath(new URL('..', import.meta.url))
const sql = await readFile(join(base, 'spec', 'schema.sql'), 'utf8')
const plumbing = new Set(['__drizzle_migrations', 'd1_migrations'])

const withoutComments = sql.replace(/--[^\n]*/g, '')
const tables = []
for (const match of withoutComments.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s*\(([\s\S]*?)\);/gi)) {
  const name = match[1]
  if (plumbing.has(name)) continue
  const columns = []
  const constraints = []
  for (const piece of splitTopLevel(match[2])) {
    if (/^(PRIMARY|UNIQUE|CHECK|FOREIGN|CONSTRAINT)\b/i.test(piece)) {
      constraints.push(piece.replace(/\s+/g, ' ').trim().toUpperCase())
    } else {
      const [columnName, ...rest] = piece.trim().split(/\s+/)
      columns.push({ name: columnName, declaration: rest.join(' ').replace(/\s+/g, ' ').trim().toUpperCase() })
    }
  }
  columns.sort((a, b) => a.name.localeCompare(b.name))
  constraints.sort()
  tables.push({ name, columns, constraints })
}

const indexes = [...withoutComments.matchAll(/CREATE\s+(UNIQUE\s+)?INDEX\s+(\w+)\s+ON\s+(\w+)\s*\(([^)]*)\)/gi)]
  .map((match) => ({
    name: match[2],
    table: match[3],
    columns: match[4].replace(/\s+/g, ' ').trim().toUpperCase(),
    unique: Boolean(match[1]),
  }))
  .filter((index) => !plumbing.has(index.table))
  .sort((a, b) => a.name.localeCompare(b.name))

tables.sort((a, b) => a.name.localeCompare(b.name))

const snapshot = { tables, indexes }
const output = join(base, 'spec', 'schema-snapshot.json')
await writeFile(output, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
console.log(`schema-dump: OK (${tables.length} tables, ${indexes.length} indexes) -> spec/schema-snapshot.json`)

function splitTopLevel(body) {
  const parts = []
  let depth = 0
  let current = ''
  for (const char of body) {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (char === ',' && depth === 0) {
      parts.push(current)
      current = ''
    } else {
      current += char
    }
  }
  if (current.trim()) parts.push(current)
  return parts
}
