/**
 * State transitions documented in docs/wallet-connection-states.md (#945).
 * Each test names the transition it covers so the doc table maps 1:1 to it.
 */
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  getWalletRegistry: () => ({ detect: () => [], getAdapter }),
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
import { useMultiWalletConnection } from "@/hooks/use-multi-wallet";

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function adapter(id: string, overrides: Partial<WalletAdapter> = {}): WalletAdapter {
  return {
    meta: {
      id, name: id, category: "extension", icon: "", installUrl: "",
      description: "", priority: 1, isAvailable: () => true,
    },
    connect: vi.fn().mockResolvedValue({ publicKey: `G${id.toUpperCase()}` }),
    disconnect: vi.fn(),
    isConnected: vi.fn().mockResolvedValue(true),
    signMessage: vi.fn(),
    signTransaction: vi.fn(),
    getPublicKey: vi.fn(),
    getNetwork: vi.fn().mockResolvedValue("testnet"),
    ...overrides,
  } as unknown as WalletAdapter;
}

function session(walletId: string, lastConnected: number): WalletSession {
  return { walletId, publicKey: `G${walletId.toUpperCase()}`, network: "testnet", lastConnected } as WalletSession;
}

const state = () => useMultiWalletStore.getState();
const onLine = vi.spyOn(navigator, "onLine", "get");

beforeEach(() => {
  vi.clearAllMocks();
  onLine.mockReturnValue(true);
  getAll.mockReturnValue([]);
  getActive.mockReturnValue(null);
  useMultiWalletStore.setState({ activeWalletId: null, wallets: {}, connectingWalletId: null, isInitializing: false });
});

afterEach(() => {
  onLine.mockReturnValue(true);
});

describe("wallet connection state transitions", () => {
  it("T1 connect: (none) → connecting → connected, and becomes active", async () => {
    const pending = deferred<{ publicKey: string }>();
    const freighter = adapter("freighter", { connect: vi.fn().mockReturnValue(pending.promise) });
    getAdapter.mockReturnValue(freighter);

    const done = state().connect("freighter");
    expect(state().wallets.freighter.status).toBe("connecting");
    expect(state().connectingWalletId).toBe("freighter");
    expect(state().activeWalletId).toBe("freighter");

    pending.resolve({ publicKey: "GFREIGHTER" });
    await done;

    expect(state().wallets.freighter).toMatchObject({ status: "connected", publicKey: "GFREIGHTER", error: null });
    expect(state().connectingWalletId).toBeNull();
    expect(sessionConnect).toHaveBeenCalledWith(freighter, "GFREIGHTER");
  });

  it("T2 connect rejected: connecting → error, with the error stored on the entry", async () => {
    const freighter = adapter("freighter", {
      connect: vi.fn().mockRejectedValue({ adapter: "freighter", code: "user_rejected", message: "User rejected" }),
    });
    getAdapter.mockReturnValue(freighter);

    await expect(state().connect("freighter")).rejects.toMatchObject({ code: "user_rejected" });

    expect(state().wallets.freighter).toMatchObject({ status: "error", error: { code: "user_rejected" } });
    expect(state().connectingWalletId).toBeNull();
    expect(sessionConnect).not.toHaveBeenCalled();
  });

  it("T3 connect while offline: (none) → error(network_offline) without calling the wallet", async () => {
    const freighter = adapter("freighter");
    getAdapter.mockReturnValue(freighter);
    onLine.mockReturnValue(false);

    await expect(state().connect("freighter")).rejects.toMatchObject({ code: "network_offline" });

    expect(freighter.connect).not.toHaveBeenCalled();
    expect(state().wallets.freighter.status).toBe("error");
  });

  it("T4 clearError: error → disconnected", async () => {
    getAdapter.mockReturnValue(adapter("freighter", { connect: vi.fn().mockRejectedValue(new Error("boom")) }));
    await expect(state().connect("freighter")).rejects.toMatchObject({ code: "internal", message: "boom" });

    state().clearError("freighter");

    expect(state().wallets.freighter).toMatchObject({ status: "disconnected", error: null });
  });

  it("T5/T6 init: saved sessions start reconnecting, then resolve to connected or disconnected", async () => {
    const liveProbe = deferred<boolean>();
    const freighter = adapter("freighter", { isConnected: vi.fn().mockReturnValue(liveProbe.promise) });
    const xbull = adapter("xbull", { isConnected: vi.fn().mockRejectedValue(new Error("locked")) });
    getAll.mockReturnValue([session("freighter", 2), session("xbull", 1)]);
    getActive.mockReturnValue(session("freighter", 2));
    getAdapter.mockImplementation((id: string) => (id === "freighter" ? freighter : xbull));

    const init = state().init();
    await vi.waitFor(() => expect(freighter.isConnected).toHaveBeenCalled());
    expect(state().wallets.freighter.status).toBe("reconnecting");
    expect(state().activeWalletId).toBe("freighter");

    liveProbe.resolve(true);
    await init;

    expect(state().wallets.freighter.status).toBe("connected");
    // A probe that throws is treated as disconnected, not error.
    expect(state().wallets.xbull.status).toBe("disconnected");
  });

  it("T7 switchWallet: changes the active wallet without touching entry statuses", () => {
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      wallets: {
        freighter: { ...entry("freighter"), status: "connected" },
        xbull: { ...entry("xbull"), status: "connected" },
      },
    });

    state().switchWallet("xbull");

    expect(state().activeWalletId).toBe("xbull");
    expect(switchTo).toHaveBeenCalledWith("xbull");
    expect(state().wallets.freighter.status).toBe("connected");
  });

  it("T8 disconnect: removes the entry and clears the session", () => {
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      wallets: { freighter: { ...entry("freighter"), status: "connected" } },
    });

    state().disconnect("freighter");

    expect(state().wallets.freighter).toBeUndefined();
    expect(state().activeWalletId).toBeNull();
    expect(sessionDisconnect).toHaveBeenCalledWith("freighter");
  });
});

describe("useMultiWalletConnection derives UI state from the active entry", () => {
  it.each([
    ["connecting", { isConnected: false, isConnecting: true }],
    ["connected", { isConnected: true, isConnecting: false }],
    ["reconnecting", { isConnected: true, isConnecting: false }],
    ["disconnected", { isConnected: false, isConnecting: false }],
    ["error", { isConnected: false, isConnecting: false }],
  ] as const)("status %s → %o", (status, expected) => {
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      wallets: { freighter: { ...entry("freighter"), status } },
    });

    const { result } = renderHook(() => useMultiWalletConnection());

    expect(result.current).toMatchObject(expected);
  });

  it("no active wallet → disconnected with no address", () => {
    const { result } = renderHook(() => useMultiWalletConnection());
    expect(result.current).toMatchObject({ isConnected: false, isConnecting: false, address: null, error: null });
  });
});

function entry(id: string) {
  return {
    adapter: adapter(id),
    publicKey: `G${id.toUpperCase()}`,
    network: "testnet" as const,
    balance: null,
    lastConnected: 1,
    error: null,
    status: "disconnected" as const,
  };
}
