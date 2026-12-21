/**
 * Tracks in-flight requests that are tagged with the input they were made for.
 *
 * Quote endpoints can answer out of order: when a user edits the amount while
 * an earlier quote is still loading, the older response must not overwrite the
 * preview for the current amount. Each request records its sequence number and
 * input key; a response is applied only if it is still the newest request AND
 * its key still matches the input on screen.
 */
export interface RequestTag {
  readonly seq: number
  readonly key: string
}

export interface LatestRequestTracker {
  /** Register a new request for `key`. Supersedes every earlier request. */
  begin(key: string): RequestTag
  /** True if `tag` is the newest request and was made for `currentKey`. */
  isCurrent(tag: RequestTag, currentKey: string): boolean
  /** True if `tag` is the newest request, regardless of input. */
  isLatest(tag: RequestTag): boolean
  /** Supersede all in-flight requests (e.g. when the input changes). */
  invalidate(): void
}

export function createLatestRequestTracker(): LatestRequestTracker {
  let latest = 0
  return {
    begin(key) {
      latest += 1
      return { seq: latest, key }
    },
    isCurrent(tag, currentKey) {
      return tag.seq === latest && tag.key === currentKey
    },
    isLatest(tag) {
      return tag.seq === latest
    },
    invalidate() {
      latest += 1
    },
  }
}

/** Builds a stable key from the inputs a quote depends on. */
export function quoteInputKey(...parts: Array<string | number | null | undefined>): string {
  return parts.map((p) => (p == null ? "" : String(p).trim())).join("|")
}
