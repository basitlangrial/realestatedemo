import { describe, expect, it } from 'vitest'
import app from '../index'
import type { Env } from '../types'

const env = {
  DB: { prepare: () => ({ first: async () => ({ ok: 1 }), all: async () => ({ results: [] }) }) },
  IMAGES: {},
  ENVIRONMENT: 'test',
} satisfies Env

describe('contract endpoints', () => {
  it('returns the exact /health contract shape and no-store header', async () => {
    const res = await app.request('/health', undefined, env)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({
      status: 'ok',
      service: 'realestate',
      checks: { d1: 'ok' },
    })
  })

  it('renders the home route for the default locale', async () => {
    const res = await app.request('/', undefined, env)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    expect(await res.text()).toContain('Find your next home')
  })

  it('renders the home route for the RTL locale', async () => {
    const res = await app.request('/ar/', undefined, env)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('<html lang="ar" dir="rtl">')
  })

  it('returns error codes, never prose, for unknown routes', async () => {
    const res = await app.request('/does-not-exist', undefined, env)
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: { code: 'not_found' } })
  })
})
