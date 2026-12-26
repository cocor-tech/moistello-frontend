/**
 * Analytics consent storage.
 *
 * Uses the same `moistello_analytics_consent` localStorage key that the root
 * layout checks before initialising any analytics tag (`"false"` = declined).
 * This module only reads and writes the user's choice; it never loads or calls
 * any tracking code.
 */
export const ANALYTICS_CONSENT_KEY = "moistello_analytics_consent"

export type AnalyticsConsent = "granted" | "declined" | null

export function readAnalyticsConsent(): AnalyticsConsent {
  try {
    const value = window.localStorage.getItem(ANALYTICS_CONSENT_KEY)
    if (value === "true") return "granted"
    if (value === "false") return "declined"
  } catch {
    // Storage unavailable (private mode / blocked): treat as "not chosen".
  }
  return null
}

export function writeAnalyticsConsent(choice: Exclude<AnalyticsConsent, null>): void {
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, choice === "granted" ? "true" : "false")
  } catch {
    // Ignore: the choice just won't persist.
  }
}
