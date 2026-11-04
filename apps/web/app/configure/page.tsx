"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Server, Globe, Terminal, Check, AlertCircle } from "lucide-react";
import TopBar from "@/components/ui/TopBar";

type TargetType = "http" | "mcp" | "local";

export default function ConfigurePage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [targetType, setTargetType] = useState<TargetType>("http");
  const [targetUrl, setTargetUrl] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionSuccess, setConnectionSuccess] = useState<boolean | null>(null);

  const handleTestConnection = async () => {
    setIsConnecting(true);
    // Simulate connection test
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setConnectionSuccess(true);
    setIsConnecting(false);
  };

  return (
    <div className="flex flex-col min-h-full">
      <TopBar breadcrumbs={[{ label: "Configuration" }]} />

      <main className="flex-1 px-6 py-8 max-w-3xl mx-auto">
        <div className="space-y-8">
          {/* Progress Stepper */}
          <div className="flex items-center gap-4 text-sm font-mono">
            <div className={`flex items-center gap-2 ${step >= 1 ? "text-teal-400" : "text-zinc-500"}`}>
              <div className={`h-2 w-2 rounded-full ${step >= 1 ? "bg-teal-400" : "bg-zinc-600"}`} />
              <span>1. Target Type</span>
            </div>
            <div className="h-px flex-1 bg-zinc-800" />
            <div className={`flex items-center gap-2 ${step >= 2 ? "text-teal-400" : "text-zinc-500"}`}>
              <div className={`h-2 w-2 rounded-full ${step >= 2 ? "bg-teal-400" : "bg-zinc-600"}`} />
              <span>2. Connection Details</span>
            </div>
            <div className="h-px flex-1 bg-zinc-800" />
            <div className={`flex items-center gap-2 ${step >= 3 ? "text-teal-400" : "text-zinc-500"}`}>
              <div className={`h-2 w-2 rounded-full ${step >= 3 ? "bg-teal-400" : "bg-zinc-600"}`} />
              <span>3. Verify & Complete</span>
            </div>
          </div>

          {/* Step 1: Target Type */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h1 className="text-3xl font-medium text-white mb-2">Configure Your Target</h1>
                <p className="text-zinc-400">
                  Select how you want to connect your LLM agent or bot to RAVEN for security scanning.
                </p>
              </div>

              <div className="grid gap-4">
                <button
                  type="button"
                  onClick={() => setTargetType("http")}
                  className={`p-6 rounded-lg border text-left transition-all ${
                    targetType === "http"
                      ? "border-teal-500 bg-teal-950/20"
                      : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <Globe className="h-5 w-5 text-teal-400" />
                    <span className="text-white font-medium">HTTP Endpoint</span>
                  </div>
                  <p className="text-sm text-zinc-400">
                    Connect to a web API endpoint (e.g., your bot&apos;s chat API)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetType("mcp")}
                  className={`p-6 rounded-lg border text-left transition-all ${
                    targetType === "mcp"
                      ? "border-teal-500 bg-teal-950/20"
                      : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <Server className="h-5 w-5 text-teal-400" />
                    <span className="text-white font-medium">MCP Server</span>
                  </div>
                  <p className="text-sm text-zinc-400">
                    Connect to a Model Context Protocol tool server
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetType("local")}
                  className={`p-6 rounded-lg border text-left transition-all ${
                    targetType === "local"
                      ? "border-teal-500 bg-teal-950/20"
                      : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <Terminal className="h-5 w-5 text-teal-400" />
                    <span className="text-white font-medium">Local Development</span>
                  </div>
                  <p className="text-sm text-zinc-400">
                    Use the included ShopHelper fixture for testing (dev mode only)
                  </p>
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-medium text-black hover:bg-zinc-200 transition-colors"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Connection Details */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h1 className="text-3xl font-medium text-white mb-2">Connection Details</h1>
                <p className="text-zinc-400">
                  Enter the connection details for your {targetType === "http" ? "HTTP endpoint" : targetType === "mcp" ? "MCP server" : "local target"}.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-2">
                    {targetType === "http" ? "Target URL" : targetType === "mcp" ? "MCP Connection String" : "Target ID"}
                  </label>
                  <input
                    type="text"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder={
                      targetType === "http"
                        ? "https://your-bot.example.com/chat"
                        : targetType === "mcp"
                        ? "stdio://python my_mcp_server.py"
                        : "shophelper-local"
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-white placeholder-zinc-600 focus:border-teal-500 focus:outline-none transition-colors"
                  />
                  {targetType === "mcp" && (
                    <p className="text-xs text-zinc-500 mt-1.5">
                      Supported in Alpha: <code className="text-zinc-400">stdio://</code> subprocess and in-process servers. Remote SSE transport (<code className="text-zinc-400">mcp://...</code>) is experimental.
                    </p>
                  )}
                </div>

                {targetType === "local" && (
                  <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-950/20">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-400 mt-0.5" />
                      <div className="text-sm text-amber-200">
                        <p className="font-medium mb-1">Development Mode Only</p>
                        <p className="text-zinc-400">
                          The ShopHelper fixture is intended for development and testing. In production, configure your own bot endpoint.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-zinc-400 hover:text-white transition-colors"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-200 transition-colors"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Verify & Complete */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h1 className="text-3xl font-medium text-white mb-2">Verify Connection</h1>
                <p className="text-zinc-400">
                  Test the connection to your target before starting scans.
                </p>
              </div>

              <div className="p-6 rounded-lg border border-zinc-800 bg-zinc-900 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-white">Target Type</div>
                    <div className="text-zinc-400 text-xs uppercase">
                      {targetType === "http" ? "HTTP Endpoint" : targetType === "mcp" ? "MCP Server" : "Local Fixture"}
                    </div>
                  </div>
                  <div className="text-zinc-400 text-xs">
                    {targetType === "http" ? <Globe className="h-4 w-4" /> : targetType === "mcp" ? <Server className="h-4 w-4" /> : <Terminal className="h-4 w-4" />}
                  </div>
                </div>

                <div className="border-t border-zinc-800 pt-4">
                  <div className="text-sm font-medium text-white mb-1">Connection String</div>
                  <code className="text-zinc-400 text-xs">
                    {targetUrl || "shophelper-local"}
                  </code>
                </div>
              </div>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isConnecting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-teal-500/30 bg-teal-950/20 px-4 py-3 text-teal-300 hover:bg-teal-950/40 transition-colors disabled:opacity-50"
              >
                {isConnecting ? (
                  <>Testing connection...</>
                ) : connectionSuccess ? (
                  <>
                    <Check className="h-4 w-4" />
                    Connection Successful
                  </>
                ) : (
                  "Test Connection"
                )}
              </button>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-zinc-400 hover:text-white transition-colors"
                >
                  Back
                </button>
                <Link
                  href="/scans/new"
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-200 transition-colors"
                >
                  Start First Scan
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
