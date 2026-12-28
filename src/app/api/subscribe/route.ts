import { NextResponse } from "next/server"
import { z } from "zod"
import { promises as fs } from "node:fs"
import path from "node:path"

export const runtime = "nodejs"

const SUBSCRIBER_FILE =
  process.env.MOISTELLO_SUBSCRIBERS_FILE || "/var/lib/moistello/subscribers.jsonl"

const WINDOW_MS = 10 * 60 * 1000
const MAX_REQUESTS_PER_WINDOW = 5
const attempts = new Map<string, number[]>()

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  topics: z
    .array(z.enum(["relaunch", "cli", "updates"]))
    .min(1)
    .max(3)
    .default(["relaunch", "cli", "updates"]),
  website: z.string().max(0).optional().default(""),
})

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64)
  return request.headers.get("x-real-ip")?.slice(0, 64) || "unknown"
}

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (attempts.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    attempts.set(ip, recent)
    return true
  }
  recent.push(now)
  attempts.set(ip, recent)
  if (attempts.size > 10000) {
    for (const [key, value] of attempts) {
      if (value.every((t) => now - t >= WINDOW_MS)) attempts.delete(key)
    }
  }
  return false
}

export async function POST(request: Request) {
  if (rateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }

  const parsed = subscribeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 })
  }

  const { email, topics } = parsed.data
  const record = {
    email,
    topics,
    createdAt: new Date().toISOString(),
  }

  try {
    await fs.mkdir(path.dirname(SUBSCRIBER_FILE), { recursive: true, mode: 0o700 })
    let existing = ""
    try {
      existing = await fs.readFile(/*turbopackIgnore: true*/ SUBSCRIBER_FILE, "utf8")
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
    }

    const alreadySubscribed = existing
      .split("\n")
      .filter(Boolean)
      .some((line) => {
        try {
          return JSON.parse(line).email === email
        } catch {
          return false
        }
      })

    if (!alreadySubscribed) {
      await fs.appendFile(/*turbopackIgnore: true*/ SUBSCRIBER_FILE, `${JSON.stringify(record)}\n`, {
        encoding: "utf8",
        mode: 0o600,
      })
    }
  } catch (error) {
    console.error("Failed to store subscription:", error instanceof Error ? error.message : "unknown error")
    return NextResponse.json(
      { error: "We could not record your request right now. Please try again later." },
      { status: 503 }
    )
  }

  return NextResponse.json(
    { ok: true, message: "You are on the list. We will be in touch with updates." },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  )
}
