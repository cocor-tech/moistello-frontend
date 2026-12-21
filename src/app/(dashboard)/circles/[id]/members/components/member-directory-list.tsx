"use client"

import React, { useEffect } from "react"
import { Search } from "lucide-react"
import { EmptyState } from "@/components/shared/empty-state"
import type { CircleMember } from "@/types"
import { MemberRowItem } from "./member-row-item"
import { getMemberContributionTotal } from "../utils/member-directory-helpers"
import { useWindowedList } from "@/hooks/use-windowed-list"

/** Rows are fixed-height when windowed so offsets can be computed, not measured. */
const DIRECTORY_ROW_HEIGHT = 112
const DIRECTORY_VIEWPORT_HEIGHT = 672

interface MemberDirectoryListProps {
  members: CircleMember[]
  currentUserId?: string
  organizerId?: string
  currency: string
  contributionsMap?: Map<string, number>
  focusedIndex: number
  onFocusedIndexChange: (index: number) => void
  onClearFilters: () => void
}

export function MemberDirectoryList({
  members,
  currentUserId,
  organizerId,
  currency,
  contributionsMap,
  focusedIndex,
  onFocusedIndexChange,
  onClearFilters,
}: MemberDirectoryListProps) {
  // Windowing keeps the DOM small for large circles; short lists render fully.
  const { enabled: isWindowed, setViewport, onScroll, scrollToIndex, start, end, padTop, padBottom } = useWindowedList({
    count: members.length,
    rowHeight: DIRECTORY_ROW_HEIGHT,
    viewportHeight: DIRECTORY_VIEWPORT_HEIGHT,
  })

  // Keyboard focus can move to a row outside the window: scroll it in first so
  // it gets mounted and can take focus itself.
  useEffect(() => {
    if (focusedIndex >= 0) scrollToIndex(focusedIndex)
  }, [focusedIndex, scrollToIndex])

  if (members.length === 0) {
    return (
      <EmptyState
        icon={<Search className="h-6 w-6" />}
        title="No matching members"
        description="Try changing or clearing the current filters."
        action={{ label: "Clear filters", onClick: onClearFilters }}
      />
    )
  }

  const handleItemKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      onFocusedIndexChange(Math.min(members.length - 1, index + 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      onFocusedIndexChange(Math.max(0, index - 1))
    } else if (e.key === "Home") {
      e.preventDefault()
      onFocusedIndexChange(0)
    } else if (e.key === "End") {
      e.preventDefault()
      onFocusedIndexChange(members.length - 1)
    }
  }

  const renderRow = (member: CircleMember, index: number) => (
    <MemberRowItem
      key={member.id}
      member={member}
      isCurrentUser={member.userId === currentUserId}
      isOrganizer={member.userId === organizerId}
      isFocused={focusedIndex === index}
      contributionTotal={getMemberContributionTotal(member, contributionsMap)}
      currency={currency}
      onSelect={() => onFocusedIndexChange(index)}
      onKeyDown={(e) => handleItemKeyDown(index, e)}
    />
  )


  return (
    <div
      role="list"
      aria-label="Member directory list"
      className="overflow-hidden border border-border/80 bg-card/40 divide-y divide-border/60"
    >
      <div className="h-0.5 w-full bg-gradient-to-r from-aurora-violet via-indigo-500/40 to-transparent" />
      {isWindowed ? (
        <div
          ref={setViewport}
          onScroll={onScroll}
          role="none"
          data-testid="member-directory-window"
          className="overflow-y-auto"
          style={{ maxHeight: DIRECTORY_VIEWPORT_HEIGHT }}
        >
          <div style={{ height: padTop }} aria-hidden="true" />
          {members.slice(start, end).map((member, offset) => (
            <div
              key={member.id}
              role="none"
              className="overflow-hidden border-b border-border/60"
              style={{ height: DIRECTORY_ROW_HEIGHT }}
            >
              {renderRow(member, start + offset)}
            </div>
          ))}
          <div style={{ height: padBottom }} aria-hidden="true" />
        </div>
      ) : (
        members.map(renderRow)
      )}
    </div>
  )
}
