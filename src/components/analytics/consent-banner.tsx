"use client"

import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { readAnalyticsConsent, writeAnalyticsConsent } from "@/lib/analytics/consent"

/**
 * Analytics consent banner. Shows on first visit, stores the visitor's choice
 * and stays hidden afterwards. It only records the choice; it does not load or
 * call any tracking code.
 */
export function ConsentBanner() {
  // Start hidden so server and first client render match; decide after mount.
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(readAnalyticsConsent() === null)
  }, [])

  if (!visible) return null

  const choose = (choice: "granted" | "declined") => {
    writeAnalyticsConsent(choice)
    setVisible(false)
  }

  return (
    <div
      role="dialog"
      aria-label="Analytics consent"
      data-testid="consent-banner"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-background/95 p-4 backdrop-blur"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          We would like to use privacy-friendly analytics to improve Moistello. You can change your mind at any time.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => choose("declined")}>
            Decline
          </Button>
          <Button variant="primary" size="sm" onClick={() => choose("granted")}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  )
}
