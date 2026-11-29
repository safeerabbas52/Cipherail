"use client";

import { FileText, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { authedPost } from "@/lib/api-client";
import { removeDoc, upsertDoc } from "@/lib/firestore";
import type { Briefing, Cheatsheet, CheatCommand } from "@/lib/types";
import { uid } from "@/lib/utils";
import { EmptyState, Field, Notice, SectionHeader } from "./ui";

const blankCheat = (): Cheatsheet => ({
  id: uid("cheat"),
  title: "",
  slug: "",
  category: "General",
  description: "",
  icon: "Terminal",
  commands: [{ id: uid("cmd"), command: "", description: "" }],
  order: 99,
});

const blankBrief = (): Briefing => ({
  id: uid("brief"),
  title: "",
  summary: "",
  severity: "Medium",
  cve: "",
  url: "",
  linkedTopicId: null,
  date: new Date().toISOString(),
});

export function ContentManager() {
  const { cheatsheets, briefings, nodes } = useData();
  const [sub, setSub] = useState<"cheats" | "briefs">("cheats");
  const [cheatForm, setCheatForm] = useState<Cheatsheet | null>(null);
  const [briefForm, setBriefForm] = useState<Briefing | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState("");
  const flash = (m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); };

  const syncLiveBriefings = async () => {
    setSyncing(true);
    try {
      const res = await authedPost<{ synced: number }>("/api/briefings/sync", {});
      flash(`Synced ${res.synced} live CVEs from CISA KEV.`);
    } catch (err) {
      flash((err as Error).message || "Could not sync briefings.");
    } finally {
      setSyncing(false);
    }
  };

  const saveCheat = async () => {
    if (!cheatForm?.title.trim()) return;
    const slug = cheatForm.slug.trim() || cheatForm.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    await upsertDoc("cheatsheets", {
      ...cheatForm,
      slug,
      commands: cheatForm.commands.filter((c) => c.command.trim()),
    });
    setCheatForm(null);
    flash("Cheatsheet saved.");
  };

  const saveBrief = async () => {
    if (!briefForm?.title.trim()) return;
    await upsertDoc("briefings", briefForm);
    setBriefForm(null);
    flash("Briefing saved.");
  };

  return (
    <div>
      <SectionHeader
        title="Cheatsheets & Daily Cyber Briefing"
        description="Manage command references and post CVE / security advisories."
        action={
          <div className="flex flex-wrap gap-2">
            {sub === "briefs" && (
              <button onClick={syncLiveBriefings} disabled={syncing} className="btn-outline">
                <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Syncing..." : "Sync live CVEs"}
              </button>
            )}
            <button onClick={() => sub === "cheats" ? setCheatForm(blankCheat()) : setBriefForm(blankBrief())} className="btn-primary">
              <Plus className="h-4 w-4" /> {sub === "cheats" ? "New cheatsheet" : "New briefing"}
            </button>
          </div>
        }
      />
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="mb-4 flex gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827]">
        {(["cheats", "briefs"] as const).map((s) => (
          <button key={s} onClick={() => setSub(s)} className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold ${sub === s ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-500"}`}>
            {s === "cheats" ? `Cheatsheets (${cheatsheets.length})` : `Briefings (${briefings.length})`}
          </button>
        ))}
      </div>

      {sub === "cheats" ? (
        cheatsheets.length === 0 ? <EmptyState>No cheatsheets yet.</EmptyState> : (
          <div className="space-y-2">
            {cheatsheets.map((c) => (
              <div key={c.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300"><FileText className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{c.title}</p>
                  <p className="truncate text-[11px] text-slate-500">{c.category} · {c.commands.length} commands · /{c.slug}</p>
                </div>
                <button onClick={() => setCheatForm({ ...c, commands: c.commands.map((x) => ({ ...x })) })} className="btn-outline h-8 text-xs">Edit</button>
                <button onClick={() => confirm(`Delete "${c.title}"?`) && removeDoc("cheatsheets", c.id)} className="btn-ghost h-8 w-8 p-0 text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        )
      ) : (
        briefings.length === 0 ? <EmptyState>No briefings posted yet.</EmptyState> : (
          <div className="space-y-2">
            {briefings.map((b) => (
              <div key={b.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
                <span className={`chip ${b.severity === "Critical" ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" : b.severity === "High" ? "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300" : "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"}`}>{b.severity}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{b.title}</p>
                  <p className="truncate text-[11px] text-slate-500">{b.cve ?? "No CVE"} · {new Date(b.date).toLocaleDateString()}</p>
                </div>
                <button onClick={() => setBriefForm({ ...b })} className="btn-outline h-8 text-xs">Edit</button>
                <button onClick={() => removeDoc("briefings", b.id)} className="btn-ghost h-8 w-8 p-0 text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        )
      )}

      <Modal open={!!cheatForm} onClose={() => setCheatForm(null)} title="Cheatsheet" className="max-w-3xl">
        {cheatForm && (
          <div className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Title"><input className="input" value={cheatForm.title} onChange={(e) => setCheatForm({ ...cheatForm, title: e.target.value })} /></Field>
              <Field label="Slug"><input className="input" value={cheatForm.slug} onChange={(e) => setCheatForm({ ...cheatForm, slug: e.target.value })} placeholder="auto-generated" /></Field>
              <Field label="Category"><input className="input" value={cheatForm.category} onChange={(e) => setCheatForm({ ...cheatForm, category: e.target.value })} /></Field>
            </div>
            <Field label="Description"><input className="input" value={cheatForm.description} onChange={(e) => setCheatForm({ ...cheatForm, description: e.target.value })} /></Field>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="label mb-0">Commands</span>
                <button onClick={() => setCheatForm({ ...cheatForm, commands: [...cheatForm.commands, { id: uid("cmd"), command: "", description: "" }] })} className="btn-outline h-8 text-xs"><Plus className="h-3.5 w-3.5" /> Add</button>
              </div>
              <div className="space-y-2">
                {cheatForm.commands.map((c: CheatCommand, i: number) => (
                  <div key={c.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input className="input font-mono text-xs" value={c.command} onChange={(e) => setCheatForm({ ...cheatForm, commands: cheatForm.commands.map((x, j) => j === i ? { ...x, command: e.target.value } : x) })} />
                    <input className="input" value={c.description} onChange={(e) => setCheatForm({ ...cheatForm, commands: cheatForm.commands.map((x, j) => j === i ? { ...x, description: e.target.value } : x) })} />
                    <button onClick={() => setCheatForm({ ...cheatForm, commands: cheatForm.commands.filter((_, j) => j !== i) })} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2"><button onClick={() => setCheatForm(null)} className="btn-outline">Cancel</button><button onClick={saveCheat} className="btn-primary">Save cheatsheet</button></div>
          </div>
        )}
      </Modal>

      <Modal open={!!briefForm} onClose={() => setBriefForm(null)} title="Cyber Briefing" className="max-w-2xl">
        {briefForm && (
          <div className="space-y-4 p-6">
            <Field label="Title"><input className="input" value={briefForm.title} onChange={(e) => setBriefForm({ ...briefForm, title: e.target.value })} /></Field>
            <Field label="Summary"><textarea rows={4} className="input" value={briefForm.summary} onChange={(e) => setBriefForm({ ...briefForm, summary: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Severity">
                <select className="input" value={briefForm.severity} onChange={(e) => setBriefForm({ ...briefForm, severity: e.target.value as Briefing["severity"] })}>
                  {(["Critical", "High", "Medium", "Low"] as const).map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="CVE (optional)"><input className="input" value={briefForm.cve ?? ""} onChange={(e) => setBriefForm({ ...briefForm, cve: e.target.value })} placeholder="CVE-2026-0001" /></Field>
            </div>
            <Field label="Reference URL"><input className="input" value={briefForm.url ?? ""} onChange={(e) => setBriefForm({ ...briefForm, url: e.target.value })} /></Field>
            <Field label="Linked topic">
              <select className="input" value={briefForm.linkedTopicId ?? ""} onChange={(e) => setBriefForm({ ...briefForm, linkedTopicId: e.target.value || null })}>
                <option value="">None</option>
                {nodes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
              </select>
            </Field>
            <div className="flex justify-end gap-2"><button onClick={() => setBriefForm(null)} className="btn-outline">Cancel</button><button onClick={saveBrief} className="btn-primary">Save briefing</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
