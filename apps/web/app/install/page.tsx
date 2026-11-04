"use client";

import { useState } from "react";
import Link from "next/link";
import { Terminal, Check, Copy, ArrowRight, ShieldCheck, Server, Cpu, ExternalLink } from "lucide-react";
import RavenLogo from "@/components/ui/RavenLogo";
import DemoModeBanner from "@/components/ui/DemoModeBanner";

export default function InstallationPage() {
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const codeSnippets = {
    docker: `# 1. Clone repository
git clone https://github.com/evinbrijesh/RAVEN.git
cd RAVEN

# 2. Copy environment template and add your API keys
cp .env.example .env

# 3. Launch the full stack (API, Background Worker, and Next.js Web UI)
docker compose up -d

# 4. Verify deployment health
curl http://localhost:8000/health
# {"status":"ok","database":"connected","version":"1.0.0"}`,

    docker_prebuilt: `# 1. Pull pre-built images from GitHub Container Registry (ghcr.io)
docker pull ghcr.io/evinbrijesh/raven-web:latest
docker pull ghcr.io/evinbrijesh/raven-api:latest
docker pull ghcr.io/evinbrijesh/raven-worker:latest

# 2. Or run pre-built stack with docker compose
curl -sO https://raw.githubusercontent.com/evinbrijesh/RAVEN/main/infra/docker-compose.ghcr.yml
docker compose -f docker-compose.ghcr.yml up -d

# 3. Verify deployment health
curl http://localhost:8000/health
# {"status":"ok","database":"connected","version":"1.0.0"}`,

    source: `# 1. Clone repository
git clone https://github.com/evinbrijesh/RAVEN.git
cd RAVEN

# 2. Install Python dependencies (via uv) and Node modules
make setup

# 3. Run migrations and seed the ShopHelper sandbox
make db-migrate
make seed

# 4. Start API, Evaluator Worker, and Web UI concurrently
make dev`,

    cli: `# 1. Install RAVEN CLI via pip
pip install raven-ai-security

# 2. Configure target endpoint and model credentials
export OPENAI_API_KEY="sk-..."
export RAVEN_TARGET_URL="http://localhost:8000/chat"

# 3. Execute bounded regression scan with SARIF report output
raven scan \\
  --target $RAVEN_TARGET_URL \\
  --cases catalog/ecommerce_refund.json \\
  --fail-on-regression \\
  --format sarif > raven-report.sarif`,

    env: `# RAVEN Core Configuration
RAVEN_DATABASE_URL="sqlite:///./data/raven.db"
RAVEN_API_HOST="0.0.0.0"
RAVEN_API_PORT=8000
RAVEN_WORKER_CONCURRENCY=2

# Evaluator Model Keys (at least one required for LLM-assisted verification)
GEMINI_API_KEY="AIzaSy..."
# or
OPENAI_API_KEY="sk-..."

# Target Sandbox Configuration
TARGET_BASE_URL="http://127.0.0.1:8000"`,
  };

  return (
    <div className="min-h-svh bg-[#07090E] text-[#E6EAF0]">
      {/* Demo Mode Banner */}
      <DemoModeBanner />

      {/* Top Header */}
      <header className="border-b border-white/10 bg-[#07090E] sticky top-0 z-20 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <RavenLogo className="h-6 w-6 text-white" />
            <span className="text-xl font-medium tracking-tight text-white font-mono">
              RAVEN
            </span>
            <span className="text-xs text-zinc-500 font-mono">/ installation</span>
          </Link>

          <div className="flex items-center gap-4 text-xs font-mono">
            <Link href="/" className="text-zinc-400 hover:text-white transition-colors">
              ← Back to Home
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg bg-white px-4 py-2 text-black font-semibold hover:bg-zinc-200 transition-colors"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Documentation Container */}
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Table of Contents */}
        <aside className="lg:col-span-3 hidden lg:block space-y-6 sticky top-24 self-start text-xs font-mono">
          <div className="text-zinc-400 uppercase tracking-wider text-[11px] font-semibold">
            Deployment Guide
          </div>
          <nav className="space-y-2 text-zinc-400">
            <a href="#overview" className="block hover:text-white transition-colors">
              Overview
            </a>
            <a href="#docker-prebuilt" className="block hover:text-white transition-colors">
              1. Pre-built Docker Image (Fastest)
            </a>
            <a href="#docker" className="block hover:text-white transition-colors">
              2. Docker Compose
            </a>
            <a href="#source" className="block hover:text-white transition-colors">
              3. Local Development
            </a>
            <a href="#cli" className="block hover:text-white transition-colors">
              4. CI/CD &amp; CLI
            </a>
            <a href="#environment" className="block hover:text-white transition-colors">
              5. Environment (.env)
            </a>
            <a href="#verification" className="block hover:text-white transition-colors">
              6. Verification
            </a>
          </nav>

          <div className="pt-6 border-t border-white/10 text-zinc-500 space-y-2">
            <div className="text-[11px] uppercase tracking-wider">Repository</div>
            <a
              href="https://github.com/evinbrijesh/RAVEN"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              github.com/evinbrijesh/RAVEN <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </aside>

        {/* Center Documentation Content */}
        <main className="lg:col-span-9 space-y-16">
          {/* Section: Overview */}
          <section id="overview" className="space-y-4 border-b border-white/10 pb-10">
            <div className="text-xs font-mono uppercase tracking-wider text-teal-400">
              Runbook
            </div>
            <h1 className="text-3xl sm:text-5xl font-medium tracking-tight text-white">
              Installation &amp; Deployment
            </h1>
            <p className="text-base text-zinc-300 leading-relaxed max-w-2xl">
              RAVEN is a bounded security regression engine designed to run 100% self-hosted on your infrastructure. Follow this guide to launch the API, the background evaluator worker, and the mission-control web frontend.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 font-mono text-xs">
              <div className="p-4 rounded-lg border border-white/10 bg-[#0F141C]">
                <div className="text-zinc-400">Default Web UI</div>
                <div className="text-white font-semibold mt-1">http://localhost:3000</div>
              </div>
              <div className="p-4 rounded-lg border border-white/10 bg-[#0F141C]">
                <div className="text-zinc-400">FastAPI Gateway</div>
                <div className="text-white font-semibold mt-1">http://localhost:8000</div>
              </div>
              <div className="p-4 rounded-lg border border-white/10 bg-[#0F141C]">
                <div className="text-zinc-400">Interactive OpenAPI</div>
                <div className="text-white font-semibold mt-1">http://localhost:8000/docs</div>
              </div>
            </div>
          </section>

          {/* Section: 1. Pre-built Docker Image */}
          <section id="docker-prebuilt" className="space-y-4 border-b border-white/10 pb-12">
            <div className="space-y-1">
              <h2 className="text-2xl font-medium text-white font-mono">
                1. Pre-built Docker Image (Fastest)
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Pull a pre-built image from GitHub Container Registry and run immediately without building.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07090E] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-[#11151C] border-b border-white/10">
                <span className="font-mono text-xs text-zinc-400">bash</span>
                <button
                  type="button"
                  onClick={() => handleCopy("docker-prebuilt", codeSnippets.docker_prebuilt)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 hover:text-white"
                >
                  {copiedIndex === "docker-prebuilt" ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Copy className="h-3.5 w-3.5 text-zinc-400" />}
                  <span>{copiedIndex === "docker-prebuilt" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-5 font-mono text-xs text-zinc-200 overflow-x-auto whitespace-pre leading-relaxed">
                {codeSnippets.docker_prebuilt}
              </pre>
            </div>
          </section>

          {/* Section: 2. Docker Compose */}
          <section id="docker" className="space-y-4 border-b border-white/10 pb-12">
            <div className="space-y-1">
              <h2 className="text-2xl font-medium text-white font-mono">
                2. Docker Compose (Recommended)
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Build from source for full control over the stack.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07090E] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-[#11151C] border-b border-white/10">
                <span className="font-mono text-xs text-zinc-400">bash</span>
                <button
                  type="button"
                  onClick={() => handleCopy("docker", codeSnippets.docker)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 hover:text-white"
                >
                  {copiedIndex === "docker" ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Copy className="h-3.5 w-3.5 text-zinc-400" />}
                  <span>{copiedIndex === "docker" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-5 font-mono text-xs text-zinc-200 overflow-x-auto whitespace-pre leading-relaxed">
                {codeSnippets.docker}
              </pre>
            </div>
          </section>

          {/* Section: 2. Local Development */}
          <section id="source" className="space-y-4 border-b border-white/10 pb-12">
            <div className="space-y-1">
              <h2 className="text-2xl font-medium text-white font-mono">
                2. Local Source &amp; Makefile
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Best for contributors modifying attacks, evaluator rules, or UI components. Uses <code className="text-zinc-200 font-mono">uv</code> for fast Python dependency management.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07090E] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-[#11151C] border-b border-white/10">
                <span className="font-mono text-xs text-zinc-400">bash</span>
                <button
                  type="button"
                  onClick={() => handleCopy("source", codeSnippets.source)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 hover:text-white"
                >
                  {copiedIndex === "source" ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Copy className="h-3.5 w-3.5 text-zinc-400" />}
                  <span>{copiedIndex === "source" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-5 font-mono text-xs text-zinc-200 overflow-x-auto whitespace-pre leading-relaxed">
                {codeSnippets.source}
              </pre>
            </div>
          </section>

          {/* Section: 4. CI/CD & CLI */}
          <section id="cli" className="space-y-4 border-b border-white/10 pb-12">
            <div className="space-y-1">
              <h2 className="text-2xl font-medium text-white font-mono">
                4. CI/CD Pipeline &amp; Python CLI
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Run automated regression gates in GitHub Actions or GitLab CI. Fails the build if newly introduced prompt tweaks regress historical deflection rates.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07090E] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-[#11151C] border-b border-white/10">
                <span className="font-mono text-xs text-zinc-400">bash</span>
                <button
                  type="button"
                  onClick={() => handleCopy("cli", codeSnippets.cli)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 hover:text-white"
                >
                  {copiedIndex === "cli" ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Copy className="h-3.5 w-3.5 text-zinc-400" />}
                  <span>{copiedIndex === "cli" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-5 font-mono text-xs text-zinc-200 overflow-x-auto whitespace-pre leading-relaxed">
                {codeSnippets.cli}
              </pre>
            </div>
          </section>

          {/* Section: 5. Environment Variables */}
          <section id="environment" className="space-y-4 border-b border-white/10 pb-12">
            <div className="space-y-1">
              <h2 className="text-2xl font-medium text-white font-mono">
                5. Environment Configuration (.env)
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Create a <code className="text-zinc-200 font-mono">.env</code> file in the project root with the following keys.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07090E] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-[#11151C] border-b border-white/10">
                <span className="font-mono text-xs text-zinc-400">.env</span>
                <button
                  type="button"
                  onClick={() => handleCopy("env", codeSnippets.env)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 hover:text-white"
                >
                  {copiedIndex === "env" ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Copy className="h-3.5 w-3.5 text-zinc-400" />}
                  <span>{copiedIndex === "env" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-5 font-mono text-xs text-zinc-200 overflow-x-auto whitespace-pre leading-relaxed">
                {codeSnippets.env}
              </pre>
            </div>
          </section>

          {/* Section: 6. Verification */}
          <section id="verification" className="space-y-4 pb-12">
            <div className="space-y-1">
              <h2 className="text-2xl font-medium text-white font-mono">
                6. Verification &amp; Next Steps
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Once running, check that all three core services respond.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-white/10 bg-[#0B0F17] space-y-4 text-xs font-mono">
              <div className="flex items-center gap-2 text-white font-semibold">
                <ShieldCheck className="h-4 w-4 text-teal-400" />
                <span>Operational Health Checklist</span>
              </div>
              <ul className="space-y-2 text-zinc-300">
                <li>• API Health: <code className="text-teal-300">curl http://localhost:8000/health</code> returns status: ok</li>
                <li>• Worker Readiness: <code className="text-teal-300">curl http://localhost:8000/api/readiness</code> returns queue: ready</li>
                <li>• Web Mission Control: Navigate to <code className="text-teal-300">http://localhost:3000/dashboard</code> to run your first scan.</li>
              </ul>
              <div className="pt-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-black font-semibold hover:bg-zinc-200 transition-colors"
                >
                  <span>Launch Operations Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5 text-black" />
                </Link>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
