#!/usr/bin/env node
// Phase 0 rule: en and en-XA must have identical key sets. Other catalogs that
// exist yet are allowed to be subsets of en until Phase 7 (see DECISIONS.md).
import { access, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../locales/', import.meta.url))
const files = ['common', 'public', 'admin', 'validation', 'emails']
const strictLocales = new Set(['en', 'en-XA'])
const errors = []

async function exists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    errors.push(`cannot parse ${path}: ${error.message}`)
    return {}
  }
}

const localeDirs = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()

const catalogs = new Map()
for (const locale of localeDirs) {
  const merged = {}
  for (const file of files) {
    const path = join(root, locale, `${file}.json`)
    if (!(await exists(path))) {
      if (strictLocales.has(locale)) errors.push(`${locale}: missing ${file}.json`)
      continue
    }
    const value = await readJson(path)
    for (const [key, text] of Object.entries(value)) {
      if (key in merged) errors.push(`${locale}: duplicate key ${key} (${file}.json)`)
      merged[key] = text
    }
  }
  catalogs.set(locale, merged)
}

if (!catalogs.has('en')) errors.push('missing en catalog')
if (!catalogs.has('en-XA')) errors.push('missing en-XA catalog')

const en = catalogs.get('en') ?? {}
const enKeys = Object.keys(en).sort()

for (const [locale, dict] of catalogs) {
  for (const [key, text] of Object.entries(dict)) {
    if (!(key in en)) errors.push(`${locale}: orphan key ${key}`)
    if (typeof text !== 'string' || text.trim() === '') errors.push(`${locale}: empty value for ${key}`)
    if (!/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)*$/.test(key)) {
      errors.push(`${locale}: unstable key format ${key}`)
    }
  }
}

if (catalogs.has('en-XA')) {
  for (const key of enKeys) {
    if (!(key in catalogs.get('en-XA'))) errors.push(`en-XA: missing key ${key}`)
  }
  const xaKeys = Object.keys(catalogs.get('en-XA')).sort()
  for (const key of xaKeys) {
    if (!(key in en)) errors.push(`en-XA: orphan key ${key}`)
  }
}

if (process.env.I18N_FULL_PARITY === '1') {
  for (const [locale, dict] of catalogs) {
    if (locale === 'en' || locale === 'en-XA') continue
    for (const key of enKeys) {
      if (!(key in dict)) errors.push(`${locale}: missing key ${key}`)
    }
  }
}

if (errors.length) {
  console.error(`i18n-check: ${errors.length} problem(s)`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(`i18n-check: OK (${localeDirs.length} catalogs, ${enKeys.length} en keys, en/en-XA parity)`)
