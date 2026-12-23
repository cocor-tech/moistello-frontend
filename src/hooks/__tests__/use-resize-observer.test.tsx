import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { render, renderHook, screen, act } from "@testing-library/react"
import { useResizeObserver } from "../use-resize-observer"

type ResizeCallback = (entries: ResizeObserverEntry[]) => void

let resizeCallback: ResizeCallback | null = null
const observe = vi.fn()
const disconnect = vi.fn()

class MockResizeObserver {
  constructor(callback: ResizeCallback) {
    resizeCallback = callback
  }

  observe = observe
  unobserve = vi.fn()
  disconnect = disconnect
}

describe("useResizeObserver", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "Date",
        "requestAnimationFrame",
        "cancelAnimationFrame",
      ],
    })
    resizeCallback = null
    observe.mockClear()
    disconnect.mockClear()
    vi.stubGlobal("ResizeObserver", MockResizeObserver)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("returns ref and initial dimensions", () => {
    const { result } = renderHook(() => useResizeObserver({ debounceMs: 50 }))
    expect(result.current.ref).toBeDefined()
    expect(result.current.width).toBe(0)
    expect(result.current.height).toBe(0)
  })

  it("observes its element and applies debounced resize updates", () => {
    function Probe() {
      const { ref, width, height } = useResizeObserver<HTMLDivElement>({
        debounceMs: 50,
      })
      return <div ref={ref}>{`${width}x${height}`}</div>
    }

    render(<Probe />)
    expect(observe).toHaveBeenCalledTimes(1)
    expect(screen.getByText("0x0")).toBeDefined()

    act(() => {
      resizeCallback?.([
        { contentRect: { width: 320, height: 180 } } as ResizeObserverEntry,
      ])
    })

    expect(screen.getByText("0x0")).toBeDefined()

    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(screen.getByText("320x180")).toBeDefined()
    expect(disconnect).not.toHaveBeenCalled()
  })

  it("disconnects its observer on unmount", () => {
    function Probe() {
      const { ref } = useResizeObserver<HTMLDivElement>({ debounceMs: 50 })
      return <div ref={ref} />
    }

    const { unmount } = render(<Probe />)
    unmount()

    expect(disconnect).toHaveBeenCalledTimes(1)
  })
})
