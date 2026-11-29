"use client";

import { Eye, EyeOff, Flag, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { getChallengeFlags, removeDoc, saveChallenge } from "@/lib/firestore";
import type { CtfChallenge, Difficulty } from "@/lib/types";
import { uid } from "@/lib/utils";
import { EmptyState, Field, Notice, SectionHeader } from "./ui";

const blank = (): CtfChallenge => ({
  id: uid("ctf"),
  title: "",
  difficulty: "Beginner",
  linkedTopicId: null,
  scenario: "",
  tasks: [{ id: uid("task"), text: "" }],
  hints: [""],
  points: 50,
  flag: "",
  published: false,
  order: 99,
});

export function ChallengeManager() {
  const { challenges, nodes, challenges: live } = useData();
  const [form, setForm] = useState<CtfChallenge | null>(null);
  const [flags, setFlags] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [showFlag, setShowFlag] = useState(false);

  useEffect(() => {
    getChallengeFlags().then(setFlags).catch(console.error);
  }, [live.length]);

  const edit = (c: CtfChallenge) => setForm({ ...c, tasks: c.tasks.map((t) => ({ ...t })), hints: [...c.hints], flag: flags[c.id] ?? "" });

  const save = async () => {
    if (!form || !form.title.trim()) return;
    await saveChallenge(form);
    setFlags((f) => ({ ...f, [form.id]: form.flag ?? "" }));
    setNotice(`"${form.title}" saved. The flag is stored in the admin-only challengeFlags collection.`);
    setForm(null);
    setTimeout(() => setNotice(""), 4000);
  };

  return (
    <div>
      <SectionHeader
        title="CTF Challenges & Labs Builder"
        description="Create hands-on challenges with tasks, hints, points and a hidden flag."
        action={<button onClick={() => setForm(blank())} className="btn-primary"><Plus className="h-4 w-4" /> New challenge</button>}
      />
      {notice && <Notice kind="success">{notice}</Notice>}

      {challenges.length === 0 ? <EmptyState>No challenges yet. Create your first lab.</EmptyState> : (
        <div className="space-y-2">
          {challenges.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300"><Flag className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{c.title}</p>
                <p className="truncate text-[11px] text-slate-500">
                  {c.difficulty} · {c.points} pts · {c.tasks.length} tasks · {c.published ? "Published" : "Draft"}
                  {c.linkedTopicId ? ` · ${nodes.find((n) => n.id === c.linkedTopicId)?.title ?? c.linkedTopicId}` : ""}
                </p>
              </div>
              <button onClick={() => edit(c)} className="btn-outline h-8 text-xs">Edit</button>
              <button
                onClick={async () => { await saveChallenge({ ...c, published: !c.published }); }}
                className="btn-outline h-8 text-xs"
              >
                {c.published ? "Unpublish" : "Publish"}
              </button>
              <button onClick={() => confirm(`Delete "${c.title}"?`) && removeDoc("challenges", c.id)} className="btn-ghost h-8 w-8 p-0 text-red-500"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.title ? "Edit challenge" : "New challenge"} className="max-w-3xl">
        {form && (
          <div className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label="Difficulty">
                <select className="input" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as Difficulty })}>
                  {(["Beginner", "Intermediate", "Advanced"] as Difficulty[]).map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Linked topic">
                <select className="input" value={form.linkedTopicId ?? ""} onChange={(e) => setForm({ ...form, linkedTopicId: e.target.value || null })}>
                  <option value="">None</option>
                  {nodes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
                </select>
              </Field>
              <Field label="Points"><input type="number" min={0} className="input" value={form.points} onChange={(e) => setForm({ ...form, points: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Scenario brief"><textarea rows={4} className="input" value={form.scenario} onChange={(e) => setForm({ ...form, scenario: e.target.value })} /></Field>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="label mb-0">Step-by-step tasks</span>
                <button onClick={() => setForm({ ...form, tasks: [...form.tasks, { id: uid("task"), text: "" }] })} className="btn-outline h-8 text-xs"><Plus className="h-3.5 w-3.5" /> Add task</button>
              </div>
              <div className="space-y-2">
                {form.tasks.map((t, i) => (
                  <div key={t.id} className="flex items-center gap-2">
                    <span className="w-5 text-center text-xs text-slate-400">{i + 1}</span>
                    <input className="input" value={t.text} onChange={(e) => setForm({ ...form, tasks: form.tasks.map((x, j) => j === i ? { ...x, text: e.target.value } : x) })} />
                    <button onClick={() => setForm({ ...form, tasks: form.tasks.filter((_, j) => j !== i) })} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="label mb-0">Hints</span>
                <button onClick={() => setForm({ ...form, hints: [...form.hints, ""] })} className="btn-outline h-8 text-xs"><Plus className="h-3.5 w-3.5" /> Add hint</button>
              </div>
              <div className="space-y-2">
                {form.hints.map((h, i) => (
                  <div key={i} className="flex gap-2">
                    <input className="input" value={h} onChange={(e) => setForm({ ...form, hints: form.hints.map((x, j) => j === i ? e.target.value : x) })} placeholder="Hint for participants" />
                    <button onClick={() => setForm({ ...form, hints: form.hints.filter((_, j) => j !== i) })} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </div>

            <Field label="Flag" hint="Stored in admin-only challengeFlags; users verify via /api/flag.">
              <div className="relative">
                <input className="input pr-10 font-mono" type={showFlag ? "text" : "password"} value={form.flag ?? ""} onChange={(e) => setForm({ ...form, flag: e.target.value })} placeholder="flag{...}" />
                <button onClick={() => setShowFlag((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">{showFlag ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </div>
            </Field>

            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              Publish this challenge (visible to all users)
            </label>

            <div className="flex justify-end gap-2"><button onClick={() => setForm(null)} className="btn-outline">Cancel</button><button onClick={save} className="btn-primary">Save challenge</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
