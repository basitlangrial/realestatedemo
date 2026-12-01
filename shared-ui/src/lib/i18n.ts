export type Direction = 'ltr' | 'rtl'

/** Pure function: locale -> text direction. No catalog access, no fetching. */
export const RTL_LOCALES = ['ar', 'ur'] as const

export function directionForLocale(locale: string): Direction {
  return (RTL_LOCALES as readonly string[]).includes(locale) ? 'rtl' : 'ltr'
}

/** Presentational components receive a translator; they never build one. */
export type Translator = (key: string) => string
