"use client";

import { Info, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function DemoModeBanner() {
  const [dismissed, setDismissed] = useState(false);
  const isProduction = process.env.NEXT_PUBLIC_RAVEN_MODE === "production";

  if (dismissed || isProduction) return null;

  return (
    <div className="bg-teal-950/40 border-b border-teal-500/30 px-4 py-2 flex items-center justify-between gap-3 z-30">
      <div className="flex items-center gap-2 text-xs font-mono">
        <Info className="h-3.5 w-3.5 text-teal-400 shrink-0" />
        <span className="text-teal-300">
          <span className="font-semibold">Demo Sandbox Mode:</span> Running with simulated ShopHelper fixture.{" "}
          <Link href="/installation" className="underline hover:text-white transition-colors ml-1">
            Install RAVEN locally
          </Link>{" "}
          or{" "}
          <Link href="/configure" className="underline hover:text-white transition-colors">
            configure a custom target
          </Link>{" "}
          to scan your live applications.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-teal-400 hover:text-teal-200 transition-colors p-1"
        aria-label="Dismiss banner"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
