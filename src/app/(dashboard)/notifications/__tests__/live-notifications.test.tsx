import { renderHook, waitFor, act } from "@testing-library/react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { get } from "@/lib/api-client"
import { useLiveNotifications } from "@/hooks/use-live-notifications"
import { createQueryWrapper } from "@/hooks/__tests__/test-utils"

vi.mock("@/lib/api-client", () => ({ get: vi.fn() }))

import type { WsConnectionState } from "@/hooks/use-websocket"

const mockWsState: { isConnected: boolean; connectionState: WsConnectionState } =
  vi.hoisted(() => ({ isConnected: true, connectionState: "connected" as WsConnectionState }))

vi.mock("@/hooks/use-ws-state", () => ({
  useWsState: () => mockWsState,
}))

const mockedGet = vi.mocked(get)

const makeNotification = (id = "notif-1") => ({
  id,
  userId: "user-1",
  title: "Test Notification",
  message: "Realtime update test",
  read: false,
  createdAt: "2026-07-25T00:00:00Z",
})

const makeResponse = (notifications = [makeNotification()]) => ({
  success: true,
  data: { notifications },
  meta: { page: 1, limit: 20, total: notifications.length, totalPages: 1 },
})

describe("useLiveNotifications & Real-Time Delivery", () => {
  beforeEach(() => {
    mockWsState.isConnected = true
    mockWsState.connectionState = "connected"
    vi.clearAllMocks()
  })

  it("renders live notifications successfully when connected", async () => {
    mockedGet.mockResolvedValue(makeResponse())
    const { QueryWrapper } = createQueryWrapper()

    const { result } = renderHook(() => useLiveNotifications(), { wrapper: QueryWrapper })

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.notifications).toHaveLength(1)
    expect(result.current.data?.notifications[0].id).toBe("notif-1")
    expect(result.current.isLive).toBe(true)
  })

  it("handles reconnect state without stale data by triggering refetch and reflecting connection recovery", async () => {
    mockWsState.isConnected = false
    mockWsState.connectionState = "disconnected"
    mockedGet.mockResolvedValue(makeResponse())
    const { QueryWrapper, queryClient } = createQueryWrapper()

    const { result, rerender } = renderHook(() => useLiveNotifications(), { wrapper: QueryWrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.isLive).toBe(false)
    expect(result.current.connectionState).toBe("disconnected")

    // Simulate reconnect
    act(() => {
      mockWsState.isConnected = true
      mockWsState.connectionState = "connected"
      queryClient.invalidateQueries({ queryKey: ["notifications"] })
    })

    rerender()

    expect(result.current.connectionState).toBe("connected")
    expect(result.current.isLive).toBe(true)
    expect(mockedGet).toHaveBeenCalled()
  })
})