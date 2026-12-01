"use client";

import Link from "next/link";
import { ArrowLeft, Shield, Server, Cpu, Database, FileCheck2, Lock, GitPullRequest } from "lucide-react";
import RavenLogo from "@/components/ui/RavenLogo";

export default function ArchitecturePage() {
  const components = [
    {
      title: "1. Control Plane (apps/api)",
      tech: "FastAPI · Python 3.12 · SQLite / PostgreSQL",
      desc: "Handles scan lifecycle, project-scoped authentication, state persistence, SSE telemetry streaming, and tamper-evident report generation. Never runs LLM prompts in request threads.",
    },
    {
      title: "2. Evaluator Worker (workers/evaluator)",
      tech: "LangGraph 1.2+ · Asyncio · SQLite Checkpointer",
      desc: "Executes the 13-node autonomous evaluation graph: Recon -> Attack Planning -> Multi-Turn Probing -> Deterministic & Semantic Arbitration -> System Prompt & Runtime Policy Hardening -> Approval Gate -> Retesting.",
    },
    {
      title: "3. Target Adapters & Security Isolation",
      tech: "HTTP (SSRF-protected) · MCP JSON-RPC 2.0 · Local ShopHelper",
      desc: "Built-in target adapters. External targets require explicit consent header (X-Raven-Scan-Consent: true), block link-local/private/loopback/metadata addresses, and forbid automatic redirects.",
    },
    {
      title: "4. Runtime Policy Gateway (raven-shield)",
      tech: "Zero external dependencies · Python SDK",
      desc: "Standalone fail-closed policy engine that intercepts agent tool calls at runtime, enforces argument schemas, and rejects injected parameter bypasses.",
    },
    {
      title: "5. Continuous CI/CD Gate",
      tech: "GitHub Action · SARIF 2.1.0 · raven-test CLI",
      desc: "Evaluates PRs, computes Attack Success Rate deltas against benign customer task completion, and blocks pull requests that reopen known security weaknesses.",
    },
  ];

  return (
    <div className="min-h-svh bg-[#07090E] text-[#E6EAF0]">
      <header className="border-b border-white/10 bg-[#07090E] sticky top-0 z-20 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <RavenLogo className="h-6 w-6 text-white" />
            <span className="text-xl font-medium tracking-tight text-white font-mono">RAVEN</span>
          </Link>
          <div className="flex items-center gap-4 text-xs font-mono">
            <Link href="/" className="text-zinc-400 hover:text-white flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </Link>
            <Link href="/dashboard" className="rounded bg-white px-3 py-1.5 text-black font-semibold hover:bg-zinc-200">
              Open Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4">
          <p className="text-xs font-mono uppercase tracking-wider text-teal-400">System Architecture</p>
          <h1 className="text-4xl font-medium text-white tracking-tight sm:text-5xl">
            Closed-Loop Assurance Pipeline
          </h1>
          <p className="text-zinc-400 text-base max-w-2xl leading-relaxed">
            RAVEN coordinates a state-machine evaluation worker, a stateless control plane, target adapters with network isolation, and a fail-closed runtime policy gateway.
          </p>
        </div>

        {/* ASCII Flowchart */}
        <div className="rounded-xl border border-white/10 bg-[#0B0F17] p-6 font-mono text-xs overflow-x-auto text-teal-300">
          <pre className="leading-relaxed">
{`[Dashboard UI] (apps/web)
       │
       ▼  (REST / SSE)
[Control Plane API] (apps/api) ──── Authenticates & Scopes Project
       │
       ▼  (Job Queue)
[LangGraph Evaluator Worker] (workers/evaluator)
  ├── 1. Recon Agent ────────── Profiles refusal style & tool surface
  ├── 2. Attack Planner ─────── Loads versioned catalog (attacks-v2.json)
  ├── 3. Mutator Engine ─────── Multi-turn evasion & semantic refinement
  ├── 4. Dual-Judge & Resolver ── Rule engine beats model opinions
  ├── 5. Hardening Compiler ─── Generates prompt diffs & raven-policy.yaml
  ├── 6. Human Approval Gate ── Atomic CAS (HTTP 409 guard)
  ├── 7. Security Retest ────── Verifies attack deflection
  └── 8. Benign Utility Suite ─ Verifies 0% customer over-refusal
       │
       ▼
[CI/CD Regression Suite] ────── Exports SARIF 2.1.0 to GitHub Security`}
          </pre>
        </div>

        {/* Component Cards */}
        <div className="space-y-6">
          <h2 className="text-2xl font-medium text-white tracking-tight">Core Subsystems</h2>
          <div className="grid gap-4">
            {components.map((c, idx) => (
              <div key={idx} className="rounded-xl border border-white/10 bg-[#0B0F17] p-6 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-mono text-base font-semibold text-white">{c.title}</h3>
                  <span className="font-mono text-[11px] text-teal-400">{c.tech}</span>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
