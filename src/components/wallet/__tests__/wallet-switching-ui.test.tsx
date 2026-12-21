import { act } from "react";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WalletAdapter, WalletSession } from "@/lib/wallet/types";

const { getAdapter, sessionConnect, sessionDisconnect, switchTo, getAll, getActive } = vi.hoisted(() => ({
  getAdapter: vi.fn(),
  sessionConnect: vi.fn(),
  sessionDisconnect: vi.fn(),
  switchTo: vi.fn(),
  getAll: vi.fn<() => WalletSession[]>(() => []),
  getActive: vi.fn<() => WalletSession | null>(() => null),
}));

vi.mock("@/lib/wallet/registry", () => ({
  getWalletRegistry: () => ({ detect: vi.fn(() => []), getAdapter }),
}));
vi.mock("@/lib/wallet/session-manager", () => ({
  getSessionManager: () => ({
    connect: sessionConnect,
    disconnect: sessionDisconnect,
    switchTo,
    getAll,
    getActive,
  }),
}));
vi.mock("@/lib/wallet/adapters", () => ({ initializeWalletAdapters: vi.fn() }));
vi.mock("@/lib/wallet/balance-cache", () => ({ fetchBalanceWithBackoff: vi.fn() }));

import { useMultiWalletStore } from "@/stores/multi-wallet-store";
import { useMultiWallet, useMultiWalletConnection } from "@/hooks/use-multi-wallet";

function adapter(id: string, publicKey: string): WalletAdapter {
  return {
    meta: { id, name: id, category: "extension", icon: "", installUrl: "", description: "", priority: 1, isAvailable: () => true },
    connect: vi.fn().mockResolvedValue({ publicKey }),
    disconnect: vi.fn(),
    isConnected: vi.fn().mockResolvedValue(true),
    signMessage: vi.fn().mockResolvedValue({ signature: `sig-${id}`, publicKey }),
    signTransaction: vi.fn().mockResolvedValue({ signedXdr: `xdr-${id}` }),
    getPublicKey: vi.fn().mockResolvedValue(publicKey),
    getNetwork: vi.fn().mockResolvedValue("testnet"),
  } as unknown as WalletAdapter;
}

describe("multi-wallet switching UI consistency (#960)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAll.mockReturnValue([]);
    getActive.mockReturnValue(null);
    useMultiWalletStore.setState({
      activeWalletId: null,
      wallets: {},
      detectedWallets: [],
      isScanning: false,
      isInitializing: false,
      connectingWalletId: null,
      isSelectorOpen: false,
      loginError: null,
      registerError: null,
    });
  });

  it("updates active address everywhere hooks read it when switching wallets", async () => {
    const freighter = adapter("freighter", "GFREIGHTER_PUBLIC_KEY_111111111111111111111111111111111111");
    const xbull = adapter("xbull", "GXBULL_PUBLIC_KEY_2222222222222222222222222222222222222222");
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      wallets: {
        freighter: { adapter: freighter, publicKey: "GFREIGHTER_PUBLIC_KEY_111111111111111111111111111111111111", network: "testnet", balance: null, lastConnected: 2, error: null, status: "connected" },
        xbull: { adapter: xbull, publicKey: "GXBULL_PUBLIC_KEY_2222222222222222222222222222222222222222", network: "testnet", balance: null, lastConnected: 1, error: null, status: "connected" },
      },
    });

    const conn = renderHook(() => useMultiWalletConnection());
    const full = renderHook(() => useMultiWallet());

    expect(conn.result.current.address).toContain("GFREIGHTER");
    expect(full.result.current.address).toContain("GFREIGHTER");
    expect(full.result.current.activeWalletId).toBe("freighter");

    act(() => {
      useMultiWalletStore.getState().switchWallet("xbull");
    });

    expect(conn.result.current.address).toContain("GXBULL");
    expect(conn.result.current.isConnected).toBe(true);
    expect(full.result.current.address).toContain("GXBULL");
    expect(full.result.current.activeWalletId).toBe("xbull");
    expect(full.result.current.activeWallet?.publicKey).toContain("GXBULL");

    await act(async () => {
      await useMultiWalletStore.getState().signMessage("hi");
    });
    expect(freighter.signMessage).not.toHaveBeenCalled();
    expect(xbull.signMessage).toHaveBeenCalledWith("hi");
  });
});
