/** Fixed conversions from ROADMAP §3. Values are multipliers to square feet. */
export const AREA_CONVERSIONS = {
  sqft: 1,
  marla: 225,
  kanal: 225 * 20,
  sqm: 10.7639,
} as const

export type AreaUnit = keyof typeof AREA_CONVERSIONS

export function toSquareFeet(value: number, unit: AreaUnit): number {
  return value * AREA_CONVERSIONS[unit]
}

/** Money is stored as an integer in minor units (ROADMAP §2). */
export function formatMoney(minorUnits: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(minorUnits / 100)
}

export function formatDate(utcIso: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone,
  }).format(new Date(utcIso))
}
