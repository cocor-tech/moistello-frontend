/**
 * wallet-settings.test.tsx
 *
 * Component tests for <WalletSettings> covering:
 *  - empty state when no wallets are connected
 *  - connected wallet list with balances and status indicator
 *  - nickname rename flow persisted to localStorage
 *  - copy public key interaction
 *  - refresh / switch / disconnect per-wallet actions
 *  - two-step "Disconnect All Wallets" confirmation
 *  - Other Wallets section for non-connected wallets
 */

import React from "react"
import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { WalletSettings } from "../wallet-settings"

// ── Mocks ────────────────────────────────────────────────────────────────────

const mockDisconnect = vi.fn().mockResolvedValue(undefined)
const mockRefreshBalance = vi.fn()
const mockSwitchWallet = vi.fn()

interface MockWallet {
  status: string
  publicKey: string
  balance?: { xlm?: string; usdc?: string }
}

let mockWallets: Record<string, MockWallet> = {}
let mockDetectedWallets: Array<{ id: string; name: string }> = []
let mockActiveWalletId: string | null = null

vi.mock("@/hooks/use-multi-wallet", () => ({
  useMultiWallet: () => ({
    wallets: mockWallets,
    detectedWallets: mockDetectedWallets,
    disconnect: mockDisconnect,
    refreshBalance: mockRefreshBalance,
    switchWallet: mockSwitchWallet,
    activeWalletId: mockActiveWalletId,
