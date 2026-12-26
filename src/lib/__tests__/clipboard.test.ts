import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { copyToClipboard, copyToClipboardWithFallback, MANUAL_COPY_MESSAGE } from "@/lib/clipboard";

describe("copyToClipboard", () => {
  const originalClipboard = navigator.clipboard;
  const originalExecCommand = document.execCommand;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: originalClipboard,
      configurable: true,
      writable: true,
    });
    document.execCommand = originalExecCommand;
  });

  it("uses navigator.clipboard.writeText when available and successful", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
      writable: true,
    });

    const result = await copyToClipboard("hello world");
    expect(result).toBe(true);
    expect(writeTextMock).toHaveBeenCalledWith("hello world");
  });

  it("falls back to document.execCommand when navigator.clipboard fails", async () => {
    const writeTextMock = vi.fn().mockRejectedValue(new Error("Permission denied"));
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
      writable: true,
    });

    const execCommandMock = vi.fn().mockReturnValue(true);
    document.execCommand = execCommandMock;

    const result = await copyToClipboard("hello world");
    expect(result).toBe(true);
    expect(execCommandMock).toHaveBeenCalledWith("copy");
  });

  it("falls back to document.execCommand when navigator.clipboard is undefined", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
      writable: true,
    });

    const execCommandMock = vi.fn().mockReturnValue(true);
    document.execCommand = execCommandMock;

    const result = await copyToClipboard("fallback text");
    expect(result).toBe(true);
    expect(execCommandMock).toHaveBeenCalledWith("copy");
  });

  it("returns false if both clipboard API and execCommand fail", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
      writable: true,
    });

    document.execCommand = vi.fn().mockImplementation(() => {
      throw new Error("execCommand failed");
    });

    const result = await copyToClipboard("failed text");
    expect(result).toBe(false);
  });

  it("surfaces a manual-copy fallback when permission is denied and execCommand returns false (issue #1044)", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("Permission denied")) },
      configurable: true,
      writable: true,
    });
    document.execCommand = vi.fn().mockReturnValue(false);

    const result = await copyToClipboardWithFallback("secret-address");
    expect(result.ok).toBe(false);
    expect(result.method).toBe("manual");
    expect(result.message).toBe(MANUAL_COPY_MESSAGE);
    expect(result.message).toMatch(/manually/i);
    // The UI gets the exact text back so it can render it for manual selection.
    expect(result.manualText).toBe("secret-address");
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("reports the execCommand method when permission denial is recovered by the fallback", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("Permission denied")) },
      configurable: true,
      writable: true,
    });
    document.execCommand = vi.fn().mockReturnValue(true);

    const result = await copyToClipboardWithFallback("hello");
    expect(result).toMatchObject({ ok: true, method: "execCommand" });
    expect(result.manualText).toBeUndefined();
  });

  it("cleans up the fallback textarea even when execCommand throws", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
      writable: true,
    });
    document.execCommand = vi.fn().mockImplementation(() => {
      throw new Error("execCommand failed");
    });

    const result = await copyToClipboardWithFallback("hello");
    expect(result).toMatchObject({ ok: false, method: "manual", manualText: "hello" });
    expect(document.querySelector("textarea")).toBeNull();
  });
});
