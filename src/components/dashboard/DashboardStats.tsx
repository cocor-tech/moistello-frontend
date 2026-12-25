"use client"

import React, { useMemo, useCallback } from "react"

interface DashboardStatsProps {
  totalBalance: number
  averageMembers: number
  circleCount: number
  filterStatus: string
  onFilterChange: (status: string) => void
}

export function DashboardStats({
  totalBalance,
  averageMembers,
  circleCount,
  filterStatus,
  onFilterChange,
}: DashboardStatsProps) {
  const formattedBalance = useMemo(() => {
    return `₦${totalBalance.toLocaleString()}`
  }, [totalBalance])

  const statuses = useMemo(() => ["all", "active", "pending", "completed"], [])

  const handleSelectStatus = useCallback(
    (status: string) => {
      onFilterChange(status)
    },
    [onFilterChange]
  )

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="p-5 rounded-2xl bg-card border border-border/70">
        <p className="text-xs text-muted-foreground uppercase font-heading tracking-wider mb-1">Total Balance</p>
        <p className="text-2xl font-bold font-heading gradient-text">{formattedBalance}</p>
      </div>
      <div className="p-5 rounded-2xl bg-card border border-border/70">
        <p className="text-xs text-muted-foreground uppercase font-heading tracking-wider mb-1">Total Circles</p>
        <p className="text-2xl font-bold font-heading gradient-text">{circleCount}</p>
      </div>
      <div className="p-5 rounded-2xl bg-card border border-border/70">
        <p className="text-xs text-muted-foreground uppercase font-heading tracking-wider mb-1">Avg Members</p>
        <p className="text-2xl font-bold font-heading gradient-text">{averageMembers}</p>
      </div>
      <div className="sm:col-span-3 flex items-center gap-2 pt-2">
        <span className="text-xs text-muted-foreground mr-2 font-heading uppercase">Filter Status:</span>
        {statuses.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => handleSelectStatus(status)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterStatus === status
                ? "bg-aurora-violet text-white"
                : "bg-card border border-border/70 text-muted-foreground hover:text-foreground"
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>
    </div>
  )
}
