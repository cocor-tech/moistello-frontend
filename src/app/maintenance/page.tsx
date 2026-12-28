import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, Clock3, ShieldCheck, TerminalSquare } from "lucide-react"
import { UpdateSubscriptionForm } from "./components/UpdateSubscriptionForm"

export const metadata: Metadata = {
  title: "Scheduled Maintenance — Moistello",
  description:
    "Moistello is undergoing platform maintenance. Follow status, roadmap, and release updates for the Moistello CLI and relaunch.",
  robots: { index: false, follow: true },
}

const STATUS = [
  {
    step: "01 / STATUS",
    title: "Maintenance in progress",
    body: "Online services are temporarily paused while platform upgrades are completed and verified.",
    accent: "border-l-aurora-violet",
    text: "text-aurora-violet",
    Icon: Clock3,
  },
  {
    step: "02 / TIMELINE",
    title: "Completion may extend",
    body: "This work may not finish early. A return-to-service date will be published only once verification is complete.",
    accent: "border-l-amber-400",
    text: "text-amber-400",
    Icon: Clock3,
  },
  {
    step: "03 / VISITORS",
    title: "No action required",
    body: "Public information pages remain reachable. We will notify subscribers as soon as service resumes.",
    accent: "border-l-emerald-400",
    text: "text-emerald-400",
    Icon: ShieldCheck,
  },
]

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/docs", label: "Documentation" },
  { href: "/status", label: "Status" },
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
]

export default function MaintenancePage() {
  return (
    <main className="min-h-screen bg-background">
      <section className="relative overflow-hidden border-b border-border bg-aurora-violet/[0.05] px-6 py-20 md:py-28">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          aria-hidden="true"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(148,163,184,.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,.12) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute bottom-0 left-0 h-1 w-1/3 bg-aurora-violet" aria-hidden="true" />
        <div className="container-premium relative max-w-4xl">
          <div className="inline-flex items-center gap-2 border-l-4 border-l-amber-400 pl-4 font-mono text-xs uppercase tracking-[0.24em] text-amber-400">
            Platform notice · Maintenance
          </div>
          <h1 className="mt-8 font-heading text-4xl font-bold leading-[1.12] tracking-tight text-foreground md:text-6xl">
            Moistello is undergoing maintenance.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
            We are strengthening the platform behind Moistello so savings circles can be run
            with greater reliability and clearer custody guarantees. The project is active;
            this maintenance may not conclude early, and we will share updates as milestones
            are verified.
          </p>
        </div>
      </section>

      <section className="container-premium py-16">
        <div className="grid gap-8 md:grid-cols-3">
          {STATUS.map(({ step, title, body, accent, text, Icon }) => (
            <div key={step} className={`border-l-4 ${accent} pl-6`}>
              <span className={`font-mono text-xs ${text}`}>{step}</span>
              <div className="mt-3 flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${text}`} aria-hidden="true" />
                <h2 className="font-heading text-base font-semibold text-foreground">{title}</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 h-px w-full bg-gradient-to-r from-aurora-violet/60 via-border to-transparent" />

        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-aurora-violet">
              <TerminalSquare className="h-4 w-4" aria-hidden="true" />
              Roadmap · Self-hosted savings
            </div>
            <h2 className="mt-5 font-heading text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              Introducing the planned Moistello CLI
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
              We are designing a command-line option for a savings-only, self-hosted mode:
              your keys and local configuration stay on your own machine, while balances and
              settlements remain verifiable on-chain through the same cryptography that
              protects the platform. No intermediary holds your funds.
            </p>
          </div>

          <div className="border-l-4 border-l-aurora-violet pl-6">
            <div className="space-y-4 font-mono text-xs">
              <div className="flex gap-4">
                <span className="text-aurora-violet">01</span>
                <span className="text-foreground">Local key custody — private keys never leave your device.</span>
              </div>
              <div className="flex gap-4">
                <span className="text-emerald-400">02</span>
                <span className="text-foreground">Verifiable settlement — on-chain contracts preserve cryptographic protection.</span>
              </div>
              <div className="flex gap-4">
                <span className="text-amber-400">03</span>
                <span className="text-foreground">Savings-only scope — no lending, credit, or custodial accounts.</span>
              </div>
            </div>
            <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              Self-hosting makes you responsible for backing up your keys. On-chain activity is
              public: local custody does not mean offline or anonymous, and no return is guaranteed.
              Specifications and availability will be announced through the updates list.
            </p>
          </div>
        </div>

        <div className="mt-16 h-px w-full bg-gradient-to-r from-emerald-400/50 via-border to-transparent" />

        <section className="mt-14 grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-start" aria-labelledby="updates-heading">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-400">
              Stay informed
            </span>
            <h2 id="updates-heading" className="mt-4 font-heading text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              Get notified when Moistello returns
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              Receive notice when maintenance completes, when the Moistello CLI is announced,
              and for other platform milestones. Your address is used only for Moistello
              status and release updates.
            </p>
          </div>
          <div className="relative border border-border bg-card px-6 py-7 md:px-8">
            <div className="absolute left-0 top-0 h-1 w-24 bg-emerald-400" aria-hidden="true" />
            <p className="mb-5 font-heading text-sm font-semibold text-foreground">
              Subscribe to status &amp; release updates
            </p>
            <UpdateSubscriptionForm />
          </div>
        </section>
      </section>

      <footer className="border-t border-border px-6 py-10">
        <div className="container-premium flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <p className="font-heading text-sm font-semibold tracking-wide text-foreground">
            Moistello
          </p>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </main>
  )
}
