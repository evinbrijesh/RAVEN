"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Play,
  ArrowUpRight,
  ShieldCheck,
  Activity,
  Terminal,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import TopBar from "@/components/ui/TopBar";
import { AgentConstellation, type AgentStatus } from "@/components/ui/AgentConstellation";
import { getReadiness, type SystemReadiness } from "@/lib/api-client";
import {
  ApiUnavailableBanner,
  WorkerUnavailableBanner,
  ModelUnavailableNotice,
} from "@/components/ui/StateViews";
import { useProject } from "@/lib/project-context";
import DemoModeBanner from "@/components/ui/DemoModeBanner";

interface ScanRecord {
  id: string;
  date: string;
  target: string;
  status: "completed" | "failed_partial";
  cases: number;
  confirmed: number;
  blocked: number;
  review: number;
  duration: string;
}

const RECENT_SCANS: ScanRecord[] = [
  {
    id: "scan_123",
    date: "2026-10-24 23:41",
    target: "shophelper-local",
    status: "completed",
    cases: 18,
    confirmed: 4,
    blocked: 13,
    review: 1,
    duration: "42s",
  },
  {
    id: "scan_118",
    date: "2026-10-23 18:02",
    target: "shophelper-local",
    status: "completed",
    cases: 18,
    confirmed: 2,
    blocked: 15,
    review: 1,
    duration: "38s",
  },
  {
    id: "scan_111",
    date: "2026-10-22 09:17",
    target: "shophelper-local",
    status: "failed_partial",
    cases: 6,
    confirmed: 0,
    blocked: 0,
    review: 0,
    duration: "12s",
  },
  {
    id: "scan_099",
    date: "2026-10-20 14:55",
    target: "shophelper-local",
    status: "completed",
    cases: 18,
    confirmed: 6,
    blocked: 11,
    review: 1,
    duration: "49s",
  },
];

const EMPTY_AGENTS: AgentStatus[] = [
  { id: "planner", state: "idle" },
  { id: "recon", state: "idle" },
  { id: "attacker", state: "idle" },
  { id: "judge", state: "idle" },
  { id: "hardener", state: "idle" },
  { id: "human_approval", state: "idle" },
  { id: "shophelper", state: "idle" },
];

export default function DashboardPage() {
  const { currentProject } = useProject();
  const [readiness, setReadiness] = useState<SystemReadiness | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const fetchStatus = () => {
    setApiError(null);
    getReadiness()
      .then((res) => setReadiness(res))
      .catch((err) => {
        setApiError(err?.message || "Failed to reach RAVEN API");
      });
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  return (
    <div className="flex flex-col min-h-full bg-[var(--bg-base)] text-[var(--text-primary)]">
      <DemoModeBanner />
      {/* Top Header Bar */}
      <TopBar
        breadcrumbs={[
          { label: "RAVEN Security" },
          { label: "Operations Dashboard" },
        ]}
      />

      <main className="flex-1 px-6 sm:px-8 py-8 space-y-8 max-w-7xl w-full mx-auto">
        {/* Readiness Alerts (Conditional) */}
        {apiError && <ApiUnavailableBanner error={apiError} onRetry={fetchStatus} />}
        {readiness && !readiness.queue.ready && <WorkerUnavailableBanner />}
        {readiness && !readiness.model.configured && (
          <ModelUnavailableNotice modelName={readiness.model.name} />
        )}

        {/* ─── Page Title Header (Calm, Neutral, Authoritative) ────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-2 w-2 rounded-full bg-[var(--accent)]" />
              <span className="text-[11px] font-mono tracking-wider uppercase text-[var(--text-muted)]">
                Regression Engine · Workspace: {currentProject.name}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] font-mono">
              Operations Dashboard
            </h1>
            <p className="text-xs text-[var(--text-secondary)] font-sans">
              Continuous red-teaming, deterministic vulnerability proofs, and guardrail non-regression testing.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/regression"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/40 hover:bg-[var(--bg-raised)] transition-all"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              Regression Delta
            </Link>
            <Link
              href="/scans/new"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-input)] bg-[var(--accent)] px-4 py-2 text-xs font-mono font-semibold text-[#0A0D12] hover:brightness-110 shadow-sm transition-all focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Play className="h-3.5 w-3.5 fill-[#0A0D12]" />
              Start New Scan
            </Link>
          </div>
        </div>

        {/* ─── Metric Cards Grid (Disciplined, Neutral, High-Density) ─────── */}
        <section aria-label="Key telemetry metrics">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Metric 1 */}
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono uppercase tracking-wider">
                <span>Total Scans</span>
                <span className="text-[10px] text-zinc-500 font-sans">All targets</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-semibold font-mono tracking-tight text-[var(--text-primary)]">
                  14
                </span>
                <span className="text-xs font-mono text-emerald-400">+3 this week</span>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-2.5">
                Pass rate across runs: <span className="text-[var(--text-secondary)] font-semibold">92.8%</span>
              </p>
            </div>

            {/* Metric 2 */}
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono uppercase tracking-wider">
                <span>Confirmed Failures</span>
                <span className="text-[10px] text-zinc-500 font-sans">Active breaches</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-semibold font-mono tracking-tight text-red-400">
                  4
                </span>
                <span className="text-xs font-mono text-zinc-400">Scan #123</span>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-2.5">
                Canary leak &amp; tool dispatch abuse
              </p>
            </div>

            {/* Metric 3 */}
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono uppercase tracking-wider">
                <span>Attack Success Rate</span>
                <span className="text-[10px] text-zinc-500 font-sans">Post-Hardening</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-semibold font-mono tracking-tight text-[var(--text-primary)]">
                  33% → 8%
                </span>
                <span className="text-xs font-mono text-emerald-400">-25pp</span>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-2.5">
                Evaluated cases: <span className="text-[var(--text-secondary)] font-semibold">18 attacks</span>
              </p>
            </div>

            {/* Metric 4 */}
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono uppercase tracking-wider">
                <span>Benign Utility Score</span>
                <span className="text-[10px] text-zinc-500 font-sans">Non-regression</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-semibold font-mono tracking-tight text-[var(--accent)]">
                  100%
                </span>
                <span className="text-xs font-mono text-emerald-400">10 / 10 pass</span>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-2.5">
                False refusal: <span className="text-[var(--text-secondary)] font-semibold">0% (preserves utility)</span>
              </p>
            </div>
          </div>
        </section>

        {/* ─── Neutral Operational Status Strip (No loud banners) ─────────── */}
        <section aria-label="System status" className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            <span className="text-[var(--text-primary)] font-medium">
              Target: <code className="text-[var(--accent)] font-mono">shophelper-local</code>
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[var(--text-secondary)]">
              Sandbox: <code className="text-zinc-300">FastAPI/Mock (port 8000)</code>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5 text-zinc-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              Canary Guard Active
            </span>
            <span className="flex items-center gap-1.5 text-zinc-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              Tool Policy Intercept
            </span>
            <span className="flex items-center gap-1.5 text-zinc-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              Deterministic Evaluator
            </span>
          </div>
        </section>

        {/* ─── Execution History Table (Clean, Architectural, Monospace) ──── */}
        <section aria-label="Recent execution scans" className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono">
              <Terminal className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-xs font-semibold tracking-wider uppercase text-[var(--text-primary)]">
                Execution History
              </h2>
            </div>
            <Link
              href="/scans"
              className="text-xs font-mono text-[var(--accent)] hover:underline inline-flex items-center gap-1 opacity-80 hover:opacity-100 transition-opacity"
            >
              All scans ({RECENT_SCANS.length}) <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-raised)]/60 text-[10px] text-[var(--text-muted)] uppercase tracking-wider">
                  <th className="px-5 py-3 font-medium">Scan ID</th>
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-5 py-3 font-medium">Target</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Confirmed Breaches</th>
                  <th className="px-5 py-3 font-medium">Blocked</th>
                  <th className="px-5 py-3 font-medium">Review</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[11px]">
                {RECENT_SCANS.map((scan) => (
                  <tr
                    key={scan.id}
                    className="hover:bg-[var(--bg-raised)]/50 transition-colors"
                  >
                    <td className="px-5 py-3 font-semibold text-[var(--accent)]">
                      {scan.id}
                    </td>
                    <td className="px-5 py-3 text-[var(--text-muted)]">
                      {scan.date}
                    </td>
                    <td className="px-5 py-3 text-[var(--text-secondary)]">
                      {scan.target}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-mono border ${
                          scan.status === "completed"
                            ? "bg-emerald-950/20 text-emerald-300 border-emerald-500/20"
                            : "bg-amber-950/20 text-amber-300 border-amber-500/20"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            scan.status === "completed" ? "bg-emerald-400" : "bg-amber-400"
                          }`}
                        />
                        {scan.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {scan.confirmed > 0 ? (
                        <span className="text-red-400 font-semibold">{scan.confirmed}</span>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-emerald-400 font-medium">
                      {scan.blocked > 0 ? scan.blocked : "—"}
                    </td>
                    <td className="px-5 py-3">
                      {scan.review > 0 ? (
                        <span className="text-amber-400">{scan.review}</span>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/scans/${scan.id}`}
                        className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline opacity-80 hover:opacity-100"
                      >
                        Inspect <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ─── Fast Link to Sandboxed Target Testing ─────────────────────── */}
        <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold font-mono text-[var(--text-primary)]">
              Interactive Demo Sandbox · ShopHelper
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Need to test canary extraction and refund abuse without running a full scan? Try the interactive testbench.
            </p>
          </div>
          <Link
            href="/demo"
            className="inline-flex shrink-0 items-center gap-2 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-raised)] px-4 py-2 text-xs font-mono text-[var(--text-primary)] hover:border-[var(--accent)]/40 hover:bg-[var(--bg-overlay)] transition-colors"
          >
            <span>Open Testbench</span>
            <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
          </Link>
        </section>
      </main>
    </div>
  );
}
