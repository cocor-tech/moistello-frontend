import { formatDistanceToNow } from "date-fns"
import {
  enUS,
  fr,
  de,
  es,
  it,
  ptBR,
  ja,
  ko,
  zhCN,
  ru,
  ar,
  hi,
  nl,
  pl,
  tr,
  vi,
  th,
  id,
  ms,
  sv,
  da,
  fi,
  nb,
  cs,
  hu,
  ro,
  sk,
  bg,
  hr,
  sr,
  sl,
  et,
  lv,
  lt,
  uk,
  be,
  ka,
  hy,
  az,
  kk,
  uz,
  mn,
} from "date-fns/locale"
import type { Locale } from "date-fns"

/**
 * Default locale used when a caller doesn't pass one explicitly. Kept as
 * `en-US` so existing call sites render identically until they opt in to the
 * active locale (see {@link useIntl}).
 */
export const DEFAULT_LOCALE = "en-US"

const isInvalidDate = (d: Date) => Number.isNaN(d.getTime())

/**
 * Map BCP-47 locale codes to date-fns Locale objects.
 * Falls back to enUS for unsupported locales.
 */
function localeCodeToDateFnsLocale(localeCode: string): Locale {
  const code = localeCode.toLowerCase().split("-")[0]
  const localeMap: Record<string, Locale> = {
    en: enUS,
    fr,
    de,
    es,
    it,
    pt: ptBR,
    ja,
    ko,
    zh: zhCN,
    ru,
    ar,
    hi,
    nl,
    pl,
    tr,
    vi,
    th,
    id,
    ms,
    sv,
    da,
    fi,
    nb,
    cs,
    hu,
    ro,
    sk,
    bg,
    hr,
    sr,
    sl,
    et,
    lv,
    lt,
    uk,
    be,
    ka,
    hy,
    az,
    kk,
    uz,
    mn,
  }
  return localeMap[code] ?? enUS
}

/**
 * `Intl` only accepts three-letter ISO 4217 codes and throws a `RangeError` for
 * anything else. `USDC` is four letters and is the default value of the app's
* own `Currency` type, so `formatCurrency(x, "USDC")` used to throw — taking
 * down every screen that renders a USDC amount, including
 * `circles/[id]/page.tsx`, which renders the contribution amount with
 * `circle.currency`. Anything non-ISO therefore falls back to a plain
 * localized number with the code appended.
 *
 * The check is case-insensitive because `Intl` is: `"usd"` is a valid code and
 * must keep going through `Intl` rather than being treated as unknown.
 */
const ISO_CURRENCY_CODE = /^[A-Za-z]{3}$/

/**
 * Format a numeric amount for a given locale. `locale` is threaded to
 * `Intl` so grouping separators, currency placement and decimal separators
 * follow the active language rather than being pinned to `en-US`. Falls back
 * to the {@link DEFAULT_LOCALE}.
 */
/**
 * Fraction digits needed so a non-zero amount does not collapse to a
 * displayed zero (or to the same string as a different tiny amount).
 *
 * Stellar's smallest unit is one stroop (1e-7 XLM), so precision is capped
 * at 7 fraction digits: 1 stroop renders as `0.0000001`, while amounts at
 * or above the caller's normal precision keep that precision unchanged
 * (XLM 4, other assets/fiat 2). Amounts smaller than half a unit at the
 * capped precision still round to zero — see {@link normalizeZero}.
 */
function fractionDigitsFor(amount: number, baseDigits: number): number {
  const abs = Math.abs(amount)
  if (!Number.isFinite(abs) || abs === 0) return baseDigits
  const needed = Math.ceil(-Math.log10(abs)) + 1
  return Math.min(7, Math.max(baseDigits, needed))
}

/**
 * Never display negative zero: `-0`, and tiny negatives that round to zero
 * at the chosen precision, render as plain `0` (`0 XLM`, `$0.00`), not
 * `-0 XLM` / `-$0.00`.
 */
function normalizeZero(amount: number, fractionDigits: number): number {
  if (amount === 0) return 0
  return Math.abs(amount) < Math.pow(10, -fractionDigits) / 2 ? 0 : amount
}

export function formatCurrency(
  amount: number,
  currency: string,
  locale: string = DEFAULT_LOCALE
): string {
  if (currency === "XLM") {
    const digits = fractionDigitsFor(amount, 4)
    const value = normalizeZero(amount, digits)
    return `${value.toLocaleString(locale, { maximumFractionDigits: digits })} XLM`
  }

  // Non-ISO codes (Stellar assets such as XLM or USDC) cannot go through
  // `Intl` with style: "currency" — it throws a RangeError on anything it
  // cannot resolve, which is an uncaught exception rather than a formatting nit,
  // and circles can legitimately be denominated in those assets. Render them as
  // a plain number plus the code, because a token has no fiat quote and a
  // currency symbol would imply one.
  if (!ISO_CURRENCY_CODE.test(currency)) {
    const digits = fractionDigitsFor(amount, 2)
    const value = normalizeZero(amount, digits)
    return `${value.toLocaleString(locale, { maximumFractionDigits: digits })} ${currency}`
  }

  const digits = fractionDigitsFor(amount, 2)
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
    maximumFractionDigits: digits,
  }).format(normalizeZero(amount, digits))
}

/**
 * Format a date for a given locale. Localization covers weekday/month/year
 * names, order of fields and the date separator.
 */
export function formatDate(
  date: string | Date,
  options?: Intl.DateTimeFormatOptions,
  locale: string = DEFAULT_LOCALE
): string {
  const d = typeof date === "string" ? new Date(date) : date

  const defaults: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
  }

  return new Intl.DateTimeFormat(locale, { ...defaults, ...options }).format(d)
}

/**
 * Date-fns Locale-aware version of formatDate.
 * Accepts a BCP-47 locale code (e.g. "fr", "en-US") and maps it to a
 * date-fns Locale object internally.
 */
export function formatDateLocalized(
  date: string | Date,
  localeCode?: string,
  options?: Intl.DateTimeFormatOptions
): string {
  return formatDate(date, options, localeCode ?? DEFAULT_LOCALE)
}

/**
 * Relative time (e.g. "2 hours ago") in the given date-fns `Locale`.
 * Date-fns localizes each supported language through its own Locale objects,
 * so `locale` is a date-fns `Locale` here (not the BCP-47 tag). Falls back to
 * a localized absolute date when the relative calculation fails.
 */
export function formatRelativeTime(
  date: string | Date,
  locale?: Locale
): string {
  const d = typeof date === "string" ? new Date(date) : date
  if (isInvalidDate(d)) return ""

  try {
    return formatDistanceToNow(d, {
      addSuffix: true,
      ...(locale ? { locale } : {}),
    })
  } catch {
    return formatDate(d)
  }
}

/**
 * Relative time with BCP-47 locale code.
 * Accepts a locale code (e.g. "fr", "en-US") and maps it to a date-fns Locale.
 * If the locale is not available, falls back to the default date-fns locale (en-US).
 */
export function formatRelativeTimeLocalized(
  date: string | Date,
  localeCode?: string
): string {
  const d = typeof date === "string" ? new Date(date) : date
  if (isInvalidDate(d)) return ""

  const locale = localeCode ? localeCodeToDateFnsLocale(localeCode) : undefined

  try {
    return formatDistanceToNow(d, {
      addSuffix: true,
      ...(locale ? { locale } : {}),
    })
  } catch {
    return formatDateLocalized(d, localeCode)
  }
}

export function formatAddress(address: string): string {
  if (!address) return ""
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

/**
 * Locale-aware integer grouping. `locale` is optional and defaults to
 * {@link DEFAULT_LOCALE} for callers that don't have the active tag handy.
 */
export function formatNumber(
  num: number,
  locale: string = DEFAULT_LOCALE
): string {
  return num.toLocaleString(locale)
}

export function formatPercentage(value: number, decimals = 2): string {
  return `${(value * 100).toFixed(decimals)}%`
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`
  }
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  if (remainingMinutes === 0) {
    return `${hours}h`
  }
  if (hours < 24) {
    return `${hours}h ${remainingMinutes}m`
  }
  const days = Math.floor(hours / 24)
  const remainingHours = hours % 24
  if (remainingHours === 0) {
    return `${days}d`
  }
  return `${days}d ${remainingHours}h`
}

export const STELLAR_ADDRESS_REGEX = /^G[A-Z2-7]{55}$/;


export interface FormatAmountOptions {
  minimumFractionDigits?: number
  maximumFractionDigits?: number
}

/**
 * Format a numeric amount with locale-aware grouping and decimal separators.
 * Handles numbers, strings, tiny amounts, edge cases (NaN, Infinity), and prevents -0.00.
 */
export function formatAmount(
  val: number | string | null | undefined,
  locale: string = DEFAULT_LOCALE,
  options?: FormatAmountOptions
): string {
  if (val === null || val === undefined || val === "") return "0.00"
  const n = typeof val === "string" ? parseFloat(val) : val
  if (typeof n !== "number" || isNaN(n) || !isFinite(n)) return "0.00"

  const minDigits = options?.minimumFractionDigits ?? 2
  const maxDigits = options?.maximumFractionDigits ?? Math.max(minDigits, 2)

  const threshold = Math.pow(10, -maxDigits) / 2
  const normalized = Math.abs(n) < threshold ? 0 : n

  return normalized.toLocaleString(locale, {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  })
}

/**
 * Format a wallet balance (typically 4 decimal places for crypto/Stellar assets).
 */
export function formatBalance(
  val?: string | number | null,
  locale: string = DEFAULT_LOCALE,
  precision: number = 4
): string {
  if (val === null || val === undefined || val === "") {
    return (0).toLocaleString(locale, {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    })
  }
  const n = typeof val === "string" ? parseFloat(val) : val
  if (typeof n !== "number" || isNaN(n) || !isFinite(n)) {
    return (0).toLocaleString(locale, {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    })
  }

  const threshold = Math.pow(10, -precision) / 2
  const normalized = Math.abs(n) < threshold ? 0 : n

  return normalized.toLocaleString(locale, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  })
}
