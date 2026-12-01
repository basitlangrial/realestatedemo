import { HomePage } from '@realestate/shared-ui'
import { hydrateRoot } from 'react-dom/client'
import { createTranslator, resolveLocale } from './i18n'

const root = document.getElementById('root')
if (root) {
  const { locale } = resolveLocale(window.location.pathname)
  hydrateRoot(root, <HomePage locale={locale} t={createTranslator(locale)} />)
}
