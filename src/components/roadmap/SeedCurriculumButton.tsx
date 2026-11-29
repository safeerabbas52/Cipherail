"use client";

import { DatabaseZap, Loader2 } from "lucide-react";
import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { authedPost } from "@/lib/api-client";

interface SeedResult {
  nodes: number;
  phases: number;
}

export function SeedCurriculumButton({ compact = false }: { compact?: boolean }) {
  const { requireAuth } = useData();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const seed = async () => {
    if (!requireAuth("Sign in to load the official Cyber Security roadmap.")) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await authedPost<SeedResult>("/api/seed", {});
      setMessage(`Loaded ${res.nodes} topics across ${res.phases} phases.`);
      setTimeout(() => window.location.reload(), 900);
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={compact ? "" : "mt-4 flex flex-col items-center gap-2"}>
      <button onClick={seed} disabled={busy} className="btn-primary">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <DatabaseZap className="h-4 w-4" />}
        Load official curriculum
      </button>
      {message && <p className="text-xs text-slate-500 dark:text-slate-400">{message}</p>}
    </div>
  );
}
