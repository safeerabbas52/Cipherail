"use client";

import { Bot, Plus, Save, ShieldAlert, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { getAiConfig, upsertDoc } from "@/lib/firestore";
import { DEFAULT_SYSTEM_INSTRUCTION } from "@/lib/gemini-shared";
import type { AiConfig } from "@/lib/types";
import { Notice, SectionHeader } from "./ui";

export function AiConfigManager() {
  const { refreshAi } = useData();
  const [config, setConfig] = useState<AiConfig | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getAiConfig().then(setConfig).catch(console.error);
  }, []);

  const save = async () => {
    if (!config) return;
    await upsertDoc("aiConfig", { ...config, id: "singleton", updatedAt: new Date().toISOString() });
    refreshAi();
    setNotice("Gemini configuration saved. All AI routes now use the new settings.");
    setTimeout(() => setNotice(""), 4000);
  };

  if (!config) return <p className="text-sm text-slate-400">Loading AI configuration...</p>;

  return (
    <div>
      <SectionHeader
        title="Gemini AI Controls & Rate Limiting"
        description="Tune the tutor's system prompt, guardrails, suggested questions and daily quotas."
        action={<button onClick={save} className="btn-primary"><Save className="h-4 w-4" /> Save configuration</button>}
      />
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="space-y-5">
        <div className="panel p-5">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <ShieldAlert className="h-4 w-4 text-amber-500" /> System instruction & guardrails
          </h3>
          <p className="mb-3 text-xs text-slate-500">This instruction is sent to gemini-2.5-flash on every chat request. Keep the domain restriction and ethical-safety clauses intact.</p>
          <textarea rows={14} className="input font-mono text-xs leading-6" value={config.systemInstruction} onChange={(e) => setConfig({ ...config, systemInstruction: e.target.value })} />
          <button onClick={() => setConfig({ ...config, systemInstruction: DEFAULT_SYSTEM_INSTRUCTION })} className="mt-2 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400">Restore default guardrailed instruction</button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="panel p-5">
            <label className="label">Daily AI message limit / user</label>
            <input type="number" min={1} className="input" value={config.dailyMessageLimit} onChange={(e) => setConfig({ ...config, dailyMessageLimit: Number(e.target.value) })} />
            <p className="mt-1 text-[11px] text-slate-400">Protects your GEMINI_API_KEY from abuse.</p>
          </div>
          <div className="panel p-5">
            <label className="label">Daily quiz limit / user</label>
            <input type="number" min={1} className="input" value={config.dailyQuizLimit} onChange={(e) => setConfig({ ...config, dailyQuizLimit: Number(e.target.value) })} />
            <p className="mt-1 text-[11px] text-slate-400">Each quiz is one Gemini call.</p>
          </div>
          <div className="panel p-5">
            <label className="label">Model</label>
            <input className="input" value={config.model} onChange={(e) => setConfig({ ...config, model: e.target.value })} />
            <p className="mt-1 text-[11px] text-slate-400">Default: gemini-2.5-flash</p>
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Bot className="h-4 w-4 text-sky-500" /> Suggested prompts</h3>
            <button onClick={() => setConfig({ ...config, suggestedPrompts: [...config.suggestedPrompts, ""] })} className="btn-outline h-8 text-xs"><Plus className="h-3.5 w-3.5" /> Add</button>
          </div>
          <div className="space-y-2">
            {config.suggestedPrompts.map((p, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" value={p} onChange={(e) => setConfig({ ...config, suggestedPrompts: config.suggestedPrompts.map((x, j) => j === i ? e.target.value : x) })} />
                <button onClick={() => setConfig({ ...config, suggestedPrompts: config.suggestedPrompts.filter((_, j) => j !== i) })} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>

        <div className="panel p-5 text-xs leading-6 text-slate-500">
          <strong className="text-slate-700 dark:text-slate-200">How enforcement works:</strong> every request to <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">/api/chat</code> and <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">/api/quiz</code> verifies the Firebase ID token server-side, reads this config with the Admin SDK, and atomically consumes one quota unit in a Firestore transaction. Suspended accounts are rejected. Flags are verified separately in <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">/api/flag</code> so users cannot read answers from Firestore.
        </div>

        <button onClick={save} className="btn-primary w-full py-3"><Save className="h-4 w-4" /> Save configuration</button>
      </div>
    </div>
  );
}
