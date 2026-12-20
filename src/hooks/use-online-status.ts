"use client"

import { useSyncExternalStore } from "react"

// The latest online/offline event wins over navigator.onLine, matching the
// previous event-driven behaviour. Cleared when nothing is subscribed.
let lastEventStatus: boolean | null = null
let subscribers = 0

function subscribe(onChange: () => void) {
  const handle = (event: Event) => {
    lastEventStatus = event.type === "online"
    onChange()
  }
  subscribers += 1
  window.addEventListener("online", handle)
  window.addEventListener("offline", handle)
  return () => {
    window.removeEventListener("online", handle)
    window.removeEventListener("offline", handle)
    subscribers -= 1
    if (subscribers === 0) lastEventStatus = null
  }
}

const getSnapshot = () => lastEventStatus ?? navigator.onLine
// Assume online on the server and during hydration so markup matches; the
// real value is read from the browser once hydration is done.
const getServerSnapshot = () => true

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
