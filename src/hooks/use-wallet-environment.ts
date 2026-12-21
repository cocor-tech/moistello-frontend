"use client"

import { useSyncExternalStore } from "react"

export interface WalletEnvironment {
  /** True once rendering on the client after hydration. Always false during SSR. */
  hasMounted: boolean
  isWebUSBAvailable: boolean
  isWebBLEAvailable: boolean
  isHardwareAvailable: boolean
  isMobileBrowser: boolean
}

/**
 * Snapshot used for the server render and for hydration. Keeping it identical
 * on both sides is what keeps the hydrated markup stable.
 */
export const SSR_WALLET_ENVIRONMENT: WalletEnvironment = Object.freeze({
  hasMounted: false,
  isWebUSBAvailable: false,
  isWebBLEAvailable: false,
  isHardwareAvailable: false,
  isMobileBrowser: false,
})

/** Reads browser-only wallet capabilities. Must only run on the client. */
export function detectWalletEnvironment(nav: Navigator): WalletEnvironment {
  const isWebUSBAvailable = "usb" in nav
  const bluetooth = (nav as Navigator & { bluetooth?: { requestDevice?: unknown } }).bluetooth
  const isWebBLEAvailable = !!bluetooth && typeof bluetooth.requestDevice === "function"
  return {
    hasMounted: true,
    isWebUSBAvailable,
    isWebBLEAvailable,
    isHardwareAvailable: isWebUSBAvailable || isWebBLEAvailable,
    isMobileBrowser: /Android|iPhone|iPad|iPod/i.test(nav.userAgent),
  }
}

// Capabilities do not change for the life of the page, so detect once and
// return the same object (useSyncExternalStore requires a stable snapshot).
let clientSnapshot: WalletEnvironment | null = null
const getClientSnapshot = () =>
  (clientSnapshot ??= detectWalletEnvironment(navigator))
const getServerSnapshot = () => SSR_WALLET_ENVIRONMENT
const subscribe = () => () => {}

/** Test-only: forget the cached detection result. */
export function __resetWalletEnvironmentCache() {
  clientSnapshot = null
}

/**
 * Wallet capability detection that never runs on the server. React renders
 * the server snapshot during SSR and hydration, then switches to the client
 * snapshot after hydration, so markup stays stable and no browser-only API is
 * touched outside the client.
 */
export function useWalletEnvironment(): WalletEnvironment {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)
}
