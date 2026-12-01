import { directionForLocale } from '@realestate/shared-ui'
import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { Link, ReactRefresh, Script, ViteClient } from 'vite-ssr-components/react'
import { createTranslator, localizedPath, type Locale } from './i18n'

const ALT_LOCALES = ['en', 'ar'] as const

/**
 * The SSR spike's output: a single deterministic, crawler-visible HTML string.
 * Hono calls this with pure shared-ui components; no framework router is used.
 */
export function renderDocument(locale: Locale, canonicalPath: string, page: ReactElement): string {
  const dir = directionForLocale(locale)
  const title = createTranslator(locale)('common.agencyName')

  return `<!doctype html>${renderToString(
    <html lang={locale} dir={dir}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <link rel="canonical" href={canonicalPath} />
        {ALT_LOCALES.map((alt) => (
          <link key={alt} rel="alternate" hrefLang={alt} href={localizedPath(alt, '/')} />
        ))}
        <link rel="alternate" hrefLang="x-default" href="/" />
        <ViteClient />
        <ReactRefresh />
        <Script src="/src/client.tsx" />
        <Link href="/src/styles.css" rel="stylesheet" />
      </head>
      <body>
        <div id="root">{page}</div>
      </body>
    </html>,
  )}`
}
