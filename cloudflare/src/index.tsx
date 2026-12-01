import { HomePage } from '@realestate/shared-ui'
import { Hono, type Context } from 'hono'
import { createTranslator, resolveLocale } from './i18n'
import { renderDocument } from './render'
import type { AppBindings } from './types'

const app = new Hono<AppBindings>()

app.get('/health', async (c) => {
  await c.env.DB.prepare('SELECT 1').first()
  return c.json(
    { status: 'ok', service: 'realestate', checks: { d1: 'ok' } },
    200,
    { 'cache-control': 'no-store' },
  )
})

function renderHome(c: Context<AppBindings>) {
  const { locale, rest } = resolveLocale(c.req.path)
  if (rest !== '/') {
    return c.json({ error: { code: 'not_found' } }, 404)
  }
  const t = createTranslator(locale)
  return c.html(renderDocument(locale, c.req.path, <HomePage locale={locale} t={t} />))
}

app.get('/', renderHome)
app.get('/ar', renderHome)
app.get('/ar/', renderHome)
app.get('/en-XA', renderHome)
app.get('/en-XA/', renderHome)

app.notFound((c) => c.json({ error: { code: 'not_found' } }, 404))
app.onError((error, c) => {
  console.error(error)
  return c.json({ error: { code: 'internal_error' } }, 500)
})

export default app
