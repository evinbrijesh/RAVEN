"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Globe, EyeOff, CheckCircle } from "lucide-react";
import RavenLogo from "@/components/ui/RavenLogo";

export default function SecurityPage() {
  const principles = [
    {
      title: "Local-First & Self-Hosted Isolation",
      desc: "Prompts, responses, customer transcripts, and canary tokens remain inside your infrastructure. No telemetry or scan data is sent to external cloud servers.",
    },
    {
      title: "Deterministic Ground Truth",
      desc: "Evaluations rely on concrete regex matches, canary token exfiltration checks, and schema parameter assertions. LLM semantic opinions never override hard deterministic evidence.",
    },
    {
      title: "SSRF & Redirect Defense",
      desc: "Remote target scanning enforces private, loopback, link-local, multicast, and cloud metadata (169.254.169.254) address blocking. Automatic HTTP redirects are strictly disabled to prevent bounce-back SSRF bypasses.",
    },
    {
      title: "Mandatory Target Authorization",
      desc: "All HTTP requests made by the scanner require the explicit header 'X-Raven-Scan-Consent: true', ensuring only authorized testbeds and staging endpoints can be evaluated.",
    },
    {
      title: "Report-Time Secret Redaction",
      desc: "Exported artifacts (SARIF, JSON, Markdown, Audit Bundles) are automatically scrubbed for API keys (sk-...), Bearer tokens, emails, phones, and canary tokens prior to release.",
    },
    {
      title: "Human Approval Gate",
      desc: "RAVEN never applies code or system prompt changes directly to production systems. Hardening diffs and runtime policy files are generated as proposals that require explicit human approval.",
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
          <p className="text-xs font-mono uppercase tracking-wider text-teal-400">Security & Privacy</p>
          <h1 className="text-4xl font-medium text-white tracking-tight sm:text-5xl">
            Security Principles & Guardrails
          </h1>
          <p className="text-zinc-400 text-base max-w-2xl leading-relaxed">
            How RAVEN protects your systems, data, and targets during automated red-team evaluations.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {principles.map((p, idx) => (
            <div key={idx} className="rounded-xl border border-white/10 bg-[#0B0F17] p-6 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-teal-400 shrink-0" />
                <h2 className="font-mono text-sm font-semibold text-white">{p.title}</h2>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed pl-6">{p.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
