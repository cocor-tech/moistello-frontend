/**
 * Copies text to the clipboard with fallback for non-secure contexts (HTTP)
 * and legacy/mobile browsers where navigator.clipboard is unavailable.
 *
 * `copyToClipboard` keeps the original boolean contract for existing
 * callers. New callers should prefer `copyToClipboardWithFallback`, which
 * never fails silently: when permission is denied and the legacy fallback
 * also fails, it returns a user-visible message plus the text itself so the
 * UI can show it for manual selection instead of leaving the user with no
 * feedback and nothing copied (issue #1044).
 */

export interface CopyResult {
  ok: boolean;
  method: "clipboard" | "execCommand" | "manual";
  /** User-visible explanation; always set when `ok` is false. */
  message: string;
  /**
   * Present only on manual fallback: the exact text the UI should render
   * (selected, where possible) so the user can copy it by hand.
   */
  manualText?: string;
}

export const MANUAL_COPY_MESSAGE =
  "Copy failed — clipboard permission was denied. Select the text and copy it manually (Ctrl/Cmd+C).";

export async function copyToClipboardWithFallback(text: string): Promise<CopyResult> {
  if (typeof window === "undefined") {
    return { ok: false, method: "manual", message: MANUAL_COPY_MESSAGE, manualText: text };
  }

  // 1. Try Navigator Clipboard API if available
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: "clipboard", message: "Copied to clipboard." };
    } catch {
      // Permission denied or not focused: fall through to the legacy path,
      // and ultimately to a manual-copy result the UI can surface.
    }
  }

  // 2. Fallback using document.execCommand("copy")
  let textArea: HTMLTextAreaElement | undefined;
  try {
    textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    if (document.execCommand("copy")) {
      return { ok: true, method: "execCommand", message: "Copied to clipboard." };
    }
  } catch {
    // Fall through to manual result below.
  } finally {
    // Always clean up, including when execCommand throws — the previous
    // implementation leaked the off-screen textarea on that path.
    textArea?.remove();
  }

  // 3. Both automated paths failed: tell the user and hand back the text
  // for manual selection instead of failing silently.
  return { ok: false, method: "manual", message: MANUAL_COPY_MESSAGE, manualText: text };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  return (await copyToClipboardWithFallback(text)).ok;
}
