import type { Translator } from '../lib/i18n'

export interface HomePageProps {
  locale: string
  t: Translator
}

/**
 * Phase 0 placeholder home. Pure: props in, no fetching, no router imports.
 * Every user-facing string comes from a catalog key.
 */
export function HomePage({ locale, t }: HomePageProps) {
  const prefix = locale === 'en' ? '' : `/${locale}`

  return (
    <>
      <header className="re-header">
        <span className="re-brand">{t('common.agencyName')}</span>
        <nav className="re-nav" aria-label={t('common.primaryNav')}>
          <a href={`${prefix}/properties`}>{t('nav.properties')}</a>
          <a href={`${prefix}/agents`}>{t('nav.agents')}</a>
          <a href={`${prefix}/about`}>{t('nav.about')}</a>
          <a href={`${prefix}/contact`}>{t('nav.contact')}</a>
        </nav>
      </header>
      <main className="re-container">
        <section className="re-hero">
          <span className="re-badge">{t('home.badge')}</span>
          <h1 className="re-title">{t('home.title')}</h1>
          <p className="re-accent">{t('home.subtitle')}</p>
          <p>{t('home.placeholderNote')}</p>
        </section>
      </main>
    </>
  )
}
