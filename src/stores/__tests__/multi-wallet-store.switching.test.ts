import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WalletAdapter, WalletSession } from "@/lib/wallet/types";

const { getAdapter, sessionConnect, sessionDisconnect, switchTo, getAll, getActive, fetchBalanceWithBackoff } =
  vi.hoisted(() => ({
    getAdapter: vi.fn(),
    sessionConnect: vi.fn(),
    sessionDisconnect: vi.fn(),
    switchTo: vi.fn(),
    getAll: vi.fn<() => WalletSession[]>(() => []),
    getActive: vi.fn<() => WalletSession | null>(() => null),
    fetchBalanceWithBackoff: vi.fn(),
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
vi.mock("@/lib/wallet/balance-cache", () => ({ fetchBalanceWithBackoff }));

import { useMultiWalletStore } from "@/stores/multi-wallet-store";

function adapter(id: string, publicKey: string): WalletAdapter {
  return {
    meta: {
      id,
      name: id,
      category: "extension",
      icon: "",
      installUrl: "",
      description: "",
      priority: 1,
      isAvailable: () => true,
    },
    connect: vi.fn().mockResolvedValue({ publicKey }),
    disconnect: vi.fn(),
    isConnected: vi.fn().mockResolvedValue(true),
    signMessage: vi.fn().mockResolvedValue({ signature: `sig-${id}`, publicKey }),
    signTransaction: vi.fn().mockResolvedValue({ signedXdr: `xdr-${id}` }),
    getPublicKey: vi.fn().mockResolvedValue(publicKey),
    getNetwork: vi.fn().mockResolvedValue("testnet"),
  } as unknown as WalletAdapter;
}

describe("multi-wallet switching (#960)", () => {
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

  it("switches active account and routes signing to the active wallet only", async () => {
    const freighter = adapter("freighter", "GFREIGHTER");
    const xbull = adapter("xbull", "GXBULL");
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      wallets: {
        freighter: {
          adapter: freighter,
          publicKey: "GFREIGHTER",
          network: "testnet",
          balance: null,
          lastConnected: 2,
          error: null,
          status: "connected",
        },
        xbull: {
          adapter: xbull,
          publicKey: "GXBULL",
          network: "testnet",
          balance: null,
          lastConnected: 1,
          error: null,
          status: "connected",
        },
      },
    });

    useMultiWalletStore.getState().switchWallet("xbull");

    const state = useMultiWalletStore.getState();
    expect(state.activeWalletId).toBe("xbull");
    expect(switchTo).toHaveBeenCalledWith("xbull");

    const sig = await state.signMessage("hello");
    expect(sig).toBe("sig-xbull");
    expect(xbull.signMessage).toHaveBeenCalledWith("hello");
    expect(freighter.signMessage).not.toHaveBeenCalled();
  });

  it("clears stale error/connecting state from previous wallet on switch", () => {
    const freighter = adapter("freighter", "GFREIGHTER");
    const xbull = adapter("xbull", "GXBULL");
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      connectingWalletId: "freighter",
      wallets: {
        freighter: {
          adapter: freighter,
          publicKey: "GFREIGHTER",
          network: "testnet",
          balance: null,
          lastConnected: 2,
          error: { adapter: "freighter", code: "internal", message: "boom" },
          status: "error",
        },
        xbull: {
          adapter: xbull,
          publicKey: "GXBULL",
          network: "testnet",
          balance: null,
          lastConnected: 1,
          error: null,
          status: "connected",
        },
      },
    });

    useMultiWalletStore.getState().switchWallet("xbull");
    const state = useMultiWalletStore.getState();

    expect(state.activeWalletId).toBe("xbull");
    expect(state.connectingWalletId).toBeNull();
    expect(state.wallets.freighter.status).toBe("disconnected");
    expect(state.wallets.freighter.error).toBeNull();
    // active wallet untouched
    expect(state.wallets.xbull.status).toBe("connected");
    expect(state.wallets.xbull.publicKey).toBe("GXBULL");
  });

  it("disconnecting active wallet selects most-recent remaining wallet", () => {
    const freighter = adapter("freighter", "GFREIGHTER");
    const xbull = adapter("xbull", "GXBULL");
    const albedo = adapter("albedo", "GALBEDO");
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      wallets: {
        freighter: { adapter: freighter, publicKey: "GFREIGHTER", network: "testnet", balance: null, lastConnected: 3, error: null, status: "connected" },
        xbull: { adapter: xbull, publicKey: "GXBULL", network: "testnet", balance: null, lastConnected: 1, error: null, status: "connected" },
        albedo: { adapter: albedo, publicKey: "GALBEDO", network: "testnet", balance: null, lastConnected: 2, error: null, status: "connected" },
      },
    });

    useMultiWalletStore.getState().disconnect("freighter");
    const state = useMultiWalletStore.getState();

    expect(state.activeWalletId).toBe("albedo");
    expect(state.wallets.freighter).toBeUndefined();
    expect(Object.keys(state.wallets).sort()).toEqual(["albedo", "xbull"]);
  });

  it("signMessage uses only the current active wallet after switch (no stale signer)", async () => {
    const freighter = adapter("freighter", "GFREIGHTER");
    const xbull = adapter("xbull", "GXBULL");
    useMultiWalletStore.setState({
      activeWalletId: "freighter",
      wallets: {
        freighter: { adapter: freighter, publicKey: "GFREIGHTER", network: "testnet", balance: null, lastConnected: 2, error: null, status: "connected" },
        xbull: { adapter: xbull, publicKey: "GXBULL", network: "testnet", balance: null, lastConnected: 1, error: null, status: "connected" },
      },
    });

    await useMultiWalletStore.getState().signMessage("before");
    useMultiWalletStore.getState().switchWallet("xbull");
    await useMultiWalletStore.getState().signMessage("after");

    expect(freighter.signMessage).toHaveBeenCalledTimes(1);
    expect(freighter.signMessage).toHaveBeenCalledWith("before");
    expect(xbull.signMessage).toHaveBeenCalledTimes(1);
    expect(xbull.signMessage).toHaveBeenCalledWith("after");
  });
});
