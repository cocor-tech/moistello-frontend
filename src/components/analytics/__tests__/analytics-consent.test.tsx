import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AnalyticsConsentBanner } from '../analytics-consent-banner'

describe('AnalyticsConsentBanner', () => {
  beforeEach(() => {
    localStorage.removeItem('analytics_consent')
    vi.clearAllMocks()
  })

  it('renders on first visit when no consent is set', () => {
    render(<AnalyticsConsentBanner />)
    expect(screen.getByText(/we use analytics to improve/i)).toBeInTheDocument()
  })

  it('persists consent choice on reload', () => {
    localStorage.setItem('analytics_consent', 'accepted')
    const { container } = render(<AnalyticsConsentBanner />)
    expect(container.firstChild).toBeNull()
  })

  it('does not trigger tracking when consent is declined', () => {
    const trackSpy = vi.fn()
    vi.stubGlobal('gtag', trackSpy)

    render(<AnalyticsConsentBanner />)
    fireEvent.click(screen.getByRole('button', { name: /decline/i }))

    expect(localStorage.getItem('analytics_consent')).toBe('declined')
    expect(trackSpy).not.toHaveBeenCalled()
    expect(screen.queryByText(/we use analytics/i)).not.toBeInTheDocument()
  })

  it('triggers tracking when consent is accepted', () => {
    const trackSpy = vi.fn()
    vi.stubGlobal('gtag', trackSpy)

    render(<AnalyticsConsentBanner />)
    fireEvent.click(screen.getByRole('button', { name: /accept/i }))

    expect(localStorage.getItem('analytics_consent')).toBe('accepted')
    expect(trackSpy).toHaveBeenCalledWith('consent', 'update', expect.any(Object))
  })
})