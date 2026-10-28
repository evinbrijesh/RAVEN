"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  History,
  ShieldCheck,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Terminal,
  Activity,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { getHealth } from "@/lib/api-client";

/* ─── Nav items with 21st.dev style icons & badges ─────────────────────── */
const NAV = [
  { href: "/",           label: "Overview",        icon: Sparkles,        kbd: "H" },
  { href: "/dashboard",  label: "Dashboard",       icon: LayoutDashboard, kbd: "D" },
  { href: "/scans/new",  label: "New Scan",        icon: PlusCircle,      kbd: "N" },
  { href: "/scans",      label: "Scans",           icon: History,         kbd: "S" },
  { href: "/regression", label: "Regression Suite",icon: ShieldCheck,     kbd: "R" },
  { href: "/docs",       label: "Docs",            icon: BookOpen,        kbd: "?" },
];

export default function Sidebar({
  collapsed = false,
  onToggle,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
}) {
  const pathname = usePathname();
  const w = collapsed ? "w-16" : "w-[240px]";

  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");
  const [latency, setLatency] = useState<number | null>(null);

  const checkHealth = useCallback(async () => {
    setStatus("checking");
    const start = performance.now();
    try {
      const res = await getHealth();
      const elapsed = Math.round(performance.now() - start);
      if (res && res.status === "ok") {
        setStatus("online");
        setLatency(elapsed);
      } else {
        setStatus("offline");
        setLatency(null);
      }
    } catch {
      setStatus("offline");
      setLatency(null);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  return (
    <aside
      className={`${w} flex-shrink-0 flex flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[width] duration-200 ease-out z-20`}
      aria-label="Main navigation"
    >
      {/* Brand & Wordmark */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--border-hairline)] px-4">
        {!collapsed ? (
          <Link href="/" className="flex items-center gap-2.5 group">
            {/* Geometric raven emblem */}
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-teal-500/20 bg-teal-950/30 text-[var(--accent)] shadow-sm">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
                <polygon points="10,2 18,16 10,12 2,16" fill="#2DD4BF" opacity={0.9} />
                <polygon points="10,12 14,9 10,6" fill="#0A0D12" opacity={0.6} />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold tracking-wider text-[var(--text-primary)] font-mono">
                RAVEN
              </span>
              <span className="text-[9px] font-mono text-[var(--text-muted)] tracking-tight">
                SEC_REGRESSION v1.0.0
              </span>
            </div>
          </Link>
        ) : (
          <Link href="/" className="mx-auto" aria-label="RAVEN home">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-teal-500/20 bg-teal-950/30 text-[var(--accent)]">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
                <polygon points="10,2 18,16 10,12 2,16" fill="#2DD4BF" opacity={0.9} />
                <polygon points="10,12 14,9 10,6" fill="#0A0D12" opacity={0.6} />
              </svg>
            </div>
          </Link>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="ml-auto rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-secondary)] transition-colors"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-2.5 py-3 space-y-1" aria-label="Primary navigation">
        {NAV.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center justify-between rounded-[var(--radius-input)] px-2.5 py-2 text-xs transition-colors
                ${isActive
                  ? "bg-teal-950/25 text-[var(--accent)] border border-teal-500/20 shadow-xs"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                }`}
              aria-current={isActive ? "page" : undefined}
            >
              <div className="flex items-center gap-3">
                <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? "text-[var(--accent)]" : "text-zinc-500 group-hover:text-zinc-300"}`} />
                {!collapsed && <span className="font-medium">{item.label}</span>}
              </div>
              {!collapsed && (
                <kbd className="hidden group-hover:inline-block rounded border border-[var(--border-hairline)] px-1 font-mono text-[9px] text-[var(--text-muted)] bg-[var(--bg-base)]">
                  {item.kbd}
                </kbd>
              )}
            </Link>
          );
        })}
      </nav>

      {/* System & Engine Status */}
      {!collapsed ? (
        <div className="border-t border-[var(--border-hairline)] px-3 pt-3 pb-6 space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] px-1">
            <span className="flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-teal-400" />
              SYSTEM STATUS
            </span>
            <button
              type="button"
              onClick={checkHealth}
              disabled={status === "checking"}
              className="hover:text-[var(--text-primary)] text-[var(--text-muted)] transition-colors p-0.5 rounded"
              title="Refresh system status"
            >
              <RefreshCw className={`h-2.5 w-2.5 ${status === "checking" ? "animate-spin text-teal-400" : ""}`} />
            </button>
          </div>

          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-base)] p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="text-[var(--text-secondary)]">CONTROL PLANE</span>
              {status === "online" ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ONLINE {latency !== null && `(${latency}ms)`}
                </span>
              ) : status === "checking" ? (
                <span className="inline-flex items-center gap-1 text-teal-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-ping" />
                  CHECKING
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-rose-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                  OFFLINE
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1 text-[9px] font-mono border-t border-[var(--border-hairline)] pt-2 text-[var(--text-muted)]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">CLI ENGINE</span>
                <span className="text-teal-400 bg-teal-950/40 px-1 py-0.5 rounded border border-teal-500/20">
                  raven-test v1.0.0
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">RUNTIME GUARD</span>
                <span className="text-zinc-400 bg-zinc-900/60 px-1 py-0.5 rounded border border-zinc-800">
                  raven-guard v1.0.0
                </span>
              </div>
            </div>

            <div className="pt-1 border-t border-[var(--border-hairline)]">
              <Link
                href="/scans/new"
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded bg-teal-950/30 hover:bg-teal-950/60 text-teal-300 hover:text-teal-200 border border-teal-500/25 text-[10px] font-mono transition-colors"
              >
                <PlusCircle className="h-3 w-3" />
                <span>Launch Scan</span>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-t border-[var(--border-hairline)] p-3 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={checkHealth}
            title={`Control Plane: ${status.toUpperCase()}${latency !== null ? ` (${latency}ms)` : ""} — click to refresh`}
            className="flex items-center justify-center p-1 rounded hover:bg-[var(--bg-raised)] transition-colors"
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status === "online"
                  ? "bg-emerald-400 animate-pulse"
                  : status === "checking"
                  ? "bg-teal-400 animate-ping"
                  : "bg-rose-400"
              }`}
            />
          </button>
        </div>
      )}
    </aside>
  );
}
