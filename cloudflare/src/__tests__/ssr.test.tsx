import { HomePage } from '@realestate/shared-ui'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../i18n'
import { renderDocument } from '../render'

describe('SSR document (Phase 0 spike)', () => {
  it('emits crawler-visible English HTML with an LTR document', () => {
    const html = renderDocument('en', '/', <HomePage locale="en" t={createTranslator('en')} />)
    expect(html).toContain('<html lang="en" dir="ltr">')
    expect(html).toContain('<h1')
    expect(html).toContain('Find your next home')
    expect(html).toContain('<div id="root">')
    expect(html).not.toContain('undefined')
  })

  it('flips to an RTL document with Arabic catalog strings', () => {
    const html = renderDocument('ar', '/ar/', <HomePage locale="ar" t={createTranslator('ar')} />)
    expect(html).toContain('<html lang="ar" dir="rtl">')
    expect(html).toContain('اعثر على منزلك القادم')
    expect(html).toMatch(/hreflang="ar"/i)
    expect(html).toMatch(/hreflang="x-default"/i)
  })

  it('exposes the pseudo-locale without inventing literals', () => {
    const html = renderDocument('en-XA', '/en-XA/', <HomePage locale="en-XA" t={createTranslator('en-XA')} />)
    expect(html).toContain('<html lang="en-XA" dir="ltr">')
    expect(html).toContain('Fïnd yöür nëxt höméé')
  })
})
