"use client";

import { Hash } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { CopyButton } from "@/components/shared/copy-button";
import { formatAddress } from "@/lib/formatters";
import { cn } from "@/lib/cn";
import type { CircleMember, MemberStatus } from "@/types";
import { memo, useMemo } from "react";
import { useWindowedList } from "@/hooks/use-windowed-list";

/** Card height (72px) + 8px gap. Rows are fixed-height so they can be windowed. */
const MEMBER_ROW_HEIGHT = 80;
const MEMBER_VIEWPORT_HEIGHT = 640;

const statusVariantMap: Record<MemberStatus, "success" | "warning" | "destructive" | "default"> = {
  active: "success",
  pending: "warning",
  invited: "info" as "default",
  defaulter: "destructive",
  left: "default",
  removed: "destructive",
};

const statusLabelMap: Record<MemberStatus, string> = {
  active: "Active",
  pending: "Pending",
  invited: "Invited",
  defaulter: "Defaulter",
  left: "Left",
  removed: "Removed",
};

interface MemberRowProps {
  member: CircleMember;
  isCurrentUser: boolean;
}

const MemberRow = memo(function MemberRow({ member, isCurrentUser }: MemberRowProps) {
  const displayName = member.userName || "Anonymous";
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <Card
      className={cn(
        "transition-colors",
        isCurrentUser && "bg-primary/5 border-primary/20",
      )}
    >
      <CardContent className="flex items-center gap-3 p-4">
        <Avatar
          fallback={initials}
          size="md"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "text-sm font-semibold text-gray-900 truncate",
              )}
            >
              {displayName}
            </span>
            {isCurrentUser && (
              <span className="text-[10px] font-medium text-primary bg-primary/10 rounded px-1.5 py-0.5">
                You
              </span>
            )}
          </div>
          {member.userAddress && (
            <p className="flex items-center gap-1 text-xs text-gray-500">
              <span>{formatAddress(member.userAddress)}</span>
              <CopyButton text={member.userAddress} />
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant="default"
            size="sm"
            className="inline-flex items-center gap-1"
          >
            <Hash className="h-3 w-3" />
            #{member.position}
          </Badge>
          <Badge
            variant={statusVariantMap[member.status] || "default"}
            size="sm"
          >
            {statusLabelMap[member.status] || member.status}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
});

interface CircleMembersListProps {
  members: CircleMember[];
  currentUserId?: string;
  className?: string;
}

export function CircleMembersList({
  members,
  currentUserId,
  className,
}: CircleMembersListProps) {
  // Long member lists are windowed: only rows near the viewport are mounted.
  const { enabled: isWindowed, setViewport, onScroll, start, end, padTop, padBottom } = useWindowedList({
    count: members.length,
    rowHeight: MEMBER_ROW_HEIGHT,
    viewportHeight: MEMBER_VIEWPORT_HEIGHT,
  });

  // Memoize the rows to prevent re-renders when parent state changes
  // Called unconditionally to maintain consistent hook order
  const memberRows = useMemo(
    () =>
      members.slice(start, end).map((member) => {
        const isCurrentUser = currentUserId != null && member.userId === currentUserId;
        return (
          <MemberRow key={member.id} member={member} isCurrentUser={isCurrentUser} />
        );
      }),
    [members, currentUserId, start, end]
  );

  if (members.length === 0) {
    return (
      <div className={cn("py-8 text-center text-sm text-gray-500", className)}>
        No members found.
      </div>
    );
  }

  if (!isWindowed) {
    return (
      <div className={cn("space-y-2", className)}>
        {memberRows}
      </div>
    );
  }

  return (
    <div
      ref={setViewport}
      onScroll={onScroll}
      data-testid="circle-members-window"
      className={cn("overflow-y-auto", className)}
      style={{ maxHeight: MEMBER_VIEWPORT_HEIGHT }}
    >
      <div style={{ height: padTop }} aria-hidden="true" />
      {memberRows.map((row) => (
        <div key={row.key} className="pb-2" style={{ height: MEMBER_ROW_HEIGHT }}>
          {row}
        </div>
      ))}
      <div style={{ height: padBottom }} aria-hidden="true" />
    </div>
  );
}
