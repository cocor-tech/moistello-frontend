"use client"

import { useState } from "react"
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react"
import { getCsrfHeaders } from "@/lib/auth/csrf"

const TOPICS = [
  { id: "relaunch", label: "Platform relaunch" },
  { id: "cli", label: "Moistello CLI" },
  { id: "updates", label: "Product updates" },
] as const

type TopicId = (typeof TOPICS)[number]["id"]

export function UpdateSubscriptionForm() {
  const [email, setEmail] = useState("")
  const [topics, setTopics] = useState<TopicId[]>(["relaunch", "cli", "updates"])
  const [website, setWebsite] = useState("")
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle")
  const [feedback, setFeedback] = useState("")

  function toggleTopic(id: TopicId) {
    setTopics((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    )
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim() || topics.length === 0) return

    setStatus("submitting")
    setFeedback("")

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getCsrfHeaders(),
        },
        body: JSON.stringify({ email: email.trim(), topics, website }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        message?: string
        error?: string
      }

      if (!response.ok) {
        setStatus("error")
        setFeedback(data.error || "Something went wrong. Please try again.")
        return
      }

      setStatus("success")
      setFeedback(data.message || "You are on the list.")
      setEmail("")
    } catch {
      setStatus("error")
      setFeedback("Unable to connect. Please try again shortly.")
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 border-l-4 border-l-emerald-400 bg-emerald-400/5 px-6 py-5"
      >
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
        <div>
          <p className="font-heading text-base font-semibold text-foreground">Subscription confirmed</p>
          <p className="mt-1 text-sm text-muted-foreground">{feedback}</p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="maintenance-email" className="sr-only">
          Email address
        </label>
        <input
          id="maintenance-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="name@company.com"
          className="min-w-0 flex-1 border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-aurora-violet focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex items-center justify-center gap-2 bg-foreground px-6 py-3 font-heading text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "submitting" ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          Notify me
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2" role="group" aria-label="Update topics">
        {TOPICS.map(({ id, label }) => (
          <label key={id} className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={topics.includes(id)}
              onChange={() => toggleTopic(id)}
              className="accent-aurora-violet"
            />
            {label}
          </label>
        ))}
      </div>

      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor="maintenance-website">Website</label>
        <input
          id="maintenance-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      {status === "error" ? (
        <p role="alert" className="font-mono text-xs text-red-400">
          {feedback}
        </p>
      ) : null}
    </form>
  )
}
