import commonEn from '../../locales/en/common.json'
import emailsEn from '../../locales/en/emails.json'
import publicEn from '../../locales/en/public.json'
import validationEn from '../../locales/en/validation.json'
import adminEn from '../../locales/en/admin.json'
import commonXa from '../../locales/en-XA/common.json'
import emailsXa from '../../locales/en-XA/emails.json'
import publicXa from '../../locales/en-XA/public.json'
import validationXa from '../../locales/en-XA/validation.json'
import adminXa from '../../locales/en-XA/admin.json'
import commonAr from '../../locales/ar/common.json'
import publicAr from '../../locales/ar/public.json'

/** Settings data (ROADMAP §3). Phase 7 completes catalogs for the rest. */
export const SETTINGS_LOCALES = ['en', 'zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur'] as const
export const CATALOG_LOCALES = [...SETTINGS_LOCALES, 'en-XA'] as const
export type Locale = (typeof CATALOG_LOCALES)[number]

/** Only these prefixes are served in Phase 0 (only they have catalogs). */
export const PHASE0_ROUTE_LOCALES = ['en', 'ar', 'en-XA'] as const
type RouteLocale = (typeof PHASE0_ROUTE_LOCALES)[number]

export type Translator = (key: string) => string

type Dict = Record<string, string>

const merge = (...parts: Dict[]): Dict => Object.assign({}, ...parts)

const catalogs: Record<string, Dict> = {
  en: merge(commonEn, publicEn, adminEn, validationEn, emailsEn),
  'en-XA': merge(commonXa, publicXa, adminXa, validationXa, emailsXa),
  // Bootstrap subset only; Phase 7 completes ar across all five catalogs.
  ar: merge(commonAr, publicAr),
}

const enCatalog = catalogs.en

export function createTranslator(locale: Locale): Translator {
  const dict = catalogs[locale] ?? enCatalog
  return (key: string) => dict[key] ?? enCatalog[key] ?? key
}

export function isRouteLocale(value: string): value is RouteLocale {
  return (PHASE0_ROUTE_LOCALES as readonly string[]).includes(value)
}

/** Default locale lives at root; other locales use /{locale}/... . */
export function resolveLocale(pathname: string): { locale: Locale; rest: string } {
  const parts = pathname.split('/')
  const candidate = parts[1]
  if (candidate && isRouteLocale(candidate) && candidate !== 'en') {
    const rest = `/${parts.slice(2).join('/')}`
    return { locale: candidate, rest: rest === '/' ? '/' : rest.replace(/\/$/, '') }
  }
  return { locale: 'en', rest: pathname.replace(/\/$/, '') || '/' }
}

export function localizedPath(locale: Locale, path: string): string {
  if (locale === 'en') return path
  const clean = path === '/' ? '' : path
  return `/${locale}${clean}`
}
