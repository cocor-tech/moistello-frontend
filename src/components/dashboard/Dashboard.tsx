"use client"

import React, { useState, useMemo, useCallback } from "react"
import { DashboardStats } from "./DashboardStats"

interface CircleSummary {
  id: string
  name: string
  balance: number
  membersCount: number
  status: string
}

interface DashboardProps {
  circles?: CircleSummary[]
  onRefresh?: () => void
}

export function Dashboard({ circles = [], onRefresh }: DashboardProps) {
  const [filterStatus, setFilterStatus] = useState<string>("all")

  const filteredCircles = useMemo(() => {
    return circles.filter((c) => {
      if (filterStatus === "all") return true
      return c.status === filterStatus
    })
  }, [circles, filterStatus])

  const totalBalance = useMemo(() => {
    return circles.reduce((acc, curr) => acc + (curr.balance || 0), 0)
  }, [circles])

  const averageMembers = useMemo(() => {
    if (circles.length === 0) return 0
    const totalMembers = circles.reduce((acc, curr) => acc + (curr.membersCount || 0), 0)
    return Math.round(totalMembers / circles.length)
  }, [circles])

  const handleFilterChange = useCallback((status: string) => {
    setFilterStatus(status)
  }, [])

  const handleRefresh = useCallback(() => {
    if (onRefresh) {
      onRefresh()
    }
  }, [onRefresh])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-heading font-bold gradient-text">Dashboard</h1>
        <button
          type="button"
          onClick={handleRefresh}
          className="px-4 py-2 rounded-xl bg-aurora-violet/20 text-aurora-violet font-medium hover:bg-aurora-violet/30 transition-colors"
        >
          Refresh
        </button>
      </div>
      <DashboardStats
        totalBalance={totalBalance}
        averageMembers={averageMembers}
        circleCount={circles.length}
        filterStatus={filterStatus}
        onFilterChange={handleFilterChange}
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredCircles.map((circle) => (
          <div key={circle.id} className="p-5 rounded-2xl bg-card border border-border/70 space-y-2">
            <h3 className="font-heading font-semibold text-lg text-foreground">{circle.name}</h3>
            <p className="text-sm text-muted-foreground">Balance: ₦{circle.balance.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">Members: {circle.membersCount}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
