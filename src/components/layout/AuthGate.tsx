"use client";

import { Lock, ShieldCheck } from "lucide-react";
import { useData } from "@/components/providers/DataProvider";

export function AuthGate({
  title,
  description,
  reason,
}: {
  title: string;
  description: string;
  reason: string;
}) {
  const { requireAuth } = useData();

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-16 sm:px-6">
      <div className="panel mx-auto max-w-xl p-10 text-center">
        <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-500/10 text-sky-500 dark:text-sky-300">
          <Lock className="h-6 w-6" />
        </span>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
          {description}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <button onClick={() => requireAuth(reason)} className="btn-primary">
            <ShieldCheck className="h-4 w-4" /> Sign in or create an account
          </button>
        </div>
        <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-slate-400">
          Free · takes 20 seconds
        </p>
      </div>
    </div>
  );
}
