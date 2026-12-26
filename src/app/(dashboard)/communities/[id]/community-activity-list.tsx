"use client"

import { TrendingUp } from "lucide-react"
import { useWindowedList } from "@/hooks/use-windowed-list"
import { formatDate } from "@/lib/formatters"

/** Rows are a fixed height when windowed so offsets can be computed, not measured. */
export const COMMUNITY_ACTIVITY_ROW_HEIGHT = 56
const COMMUNITY_ACTIVITY_VIEWPORT_HEIGHT = 448

export interface CommunityActivityItem {
  id: string
  createdAt: string
  metadata?: Record<string, string>
}

interface CommunityActivityListProps<T extends CommunityActivityItem> {
  events: T[]
  getLabel: (event: T) => string
}

export function CommunityActivityList<T extends CommunityActivityItem>({ events, getLabel }: CommunityActivityListProps<T>) {
  // Windowing keeps the DOM small for busy communities; short feeds render fully.
  const { enabled: isWindowed, setViewport, onScroll, start, end, padTop, padBottom } = useWindowedList({
    count: events.length,
    rowHeight: COMMUNITY_ACTIVITY_ROW_HEIGHT,
    viewportHeight: COMMUNITY_ACTIVITY_VIEWPORT_HEIGHT,
  })
  const visible = isWindowed ? events.slice(start, end) : events

  return (
    <div
      ref={isWindowed ? setViewport : undefined}
      onScroll={isWindowed ? onScroll : undefined}
      data-testid="community-activity-window"
      className={isWindowed ? "overflow-y-auto" : undefined}
      style={isWindowed ? { maxHeight: COMMUNITY_ACTIVITY_VIEWPORT_HEIGHT } : undefined}
    >
      {isWindowed && <div style={{ height: padTop }} aria-hidden="true" />}
      <div className={isWindowed ? undefined : "space-y-3"}>
        {visible.map((event) => (
          <div
            key={event.id}
            data-testid="community-activity-row"
            className="flex items-start gap-3 text-sm"
            style={isWindowed ? { height: COMMUNITY_ACTIVITY_ROW_HEIGHT, overflow: "hidden" } : undefined}
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-aurora-violet/10 text-aurora-violet mt-0.5 shrink-0">
              <TrendingUp className="h-3 w-3" />
            </div>
            <div className="min-w-0">
              <p className="text-foreground">
                <span className="font-medium">{event.metadata?.actorName ?? "Someone"}</span>{" "}
                {getLabel(event)}
              </p>
              <p className="text-xs text-muted-foreground">{formatDate(event.createdAt)}</p>
            </div>
          </div>
        ))}
      </div>
      {isWindowed && <div style={{ height: padBottom }} aria-hidden="true" />}
    </div>
  )
}
