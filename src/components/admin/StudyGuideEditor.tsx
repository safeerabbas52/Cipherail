"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useData } from "@/components/providers/DataProvider";
import { upsertDoc } from "@/lib/firestore";
import type { Resource, ResourceType } from "@/lib/types";
import { uid } from "@/lib/utils";
import { EmptyState, Field, Notice, SectionHeader } from "./ui";

export function StudyGuideEditor({ initialEditId }: { initialEditId: string | null }) {
  const { nodes } = useData();
  const [selectedId, setSelectedId] = useState<string | null>(initialEditId ?? nodes[0]?.id ?? null);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [overview, setOverview] = useState("");
  const [realWorld, setRealWorld] = useState("");
  const [concepts, setConcepts] = useState<string[]>([]);
  const [commands, setCommands] = useState<Array<{ id: string; command: string; description: string }>>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [preview, setPreview] = useState(false);

  const selected = useMemo(() => nodes.find((n) => n.id === selectedId) ?? null, [nodes, selectedId]);
  const filtered = nodes.filter((n) => n.title.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    if (!selected) return;
    setOverview(selected.studyGuide.overview);
    setRealWorld(selected.studyGuide.realWorld);
    setConcepts([...selected.studyGuide.keyConcepts]);
    setCommands(selected.studyGuide.commands.map((c) => ({ id: c.id ?? uid("cmd"), command: c.command, description: c.description })));
    setResources(selected.studyGuide.resources.map((r) => ({ ...r })));
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (initialEditId) setSelectedId(initialEditId);
  }, [initialEditId]);

  const save = async () => {
    if (!selected) return;
    await upsertDoc("roadmapNodes", {
      ...selected,
      studyGuide: {
        overview,
        realWorld,
        keyConcepts: concepts.filter((c) => c.trim()),
        commands: commands.filter((c) => c.command.trim()),
        resources: resources.filter((r) => r.url.trim()),
      },
    });
    setNotice(`Study guide for "${selected.title}" saved.`);
    setTimeout(() => setNotice(""), 3500);
  };

  if (nodes.length === 0) return <EmptyState>No topics available. Seed the roadmap first.</EmptyState>;

  return (
    <div>
      <SectionHeader
        title="Topic Study Guide Editor"
        description="Edit rich markdown explanations, key concepts, CLI examples and curated resources."
        action={<button onClick={save} className="btn-primary"><Save className="h-4 w-4" /> Save guide</button>}
      />
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <div className="panel h-fit p-3">
          <input className="input mb-2" placeholder="Find a topic..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="max-h-[65vh] space-y-1 overflow-y-auto">
            {filtered.map((n) => (
              <button
                key={n.id}
                onClick={() => setSelectedId(n.id)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-xs ${selectedId === n.id ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
              >
                {n.title}
              </button>
            ))}
          </div>
        </div>

        {selected && (
          <div className="space-y-5">
            <div className="panel p-5">
              <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">Editing: {selected.title}</h3>
              <div className="space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="label mb-0">Overview (Markdown)</span>
                    <button onClick={() => setPreview((p) => !p)} className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">{preview ? "Edit" : "Preview"}</button>
                  </div>
                  {preview ? (
                    <div className="prose-cyber min-h-[180px] rounded-lg border border-slate-200 p-4 dark:border-slate-700"><ReactMarkdown remarkPlugins={[remarkGfm]}>{overview}</ReactMarkdown></div>
                  ) : (
                    <textarea rows={12} className="input font-mono text-xs leading-6" value={overview} onChange={(e) => setOverview(e.target.value)} />
                  )}
                </div>
                <Field label="Real-world relevance">
                  <textarea rows={3} className="input" value={realWorld} onChange={(e) => setRealWorld(e.target.value)} />
                </Field>
              </div>
            </div>

            <div className="panel p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Key concepts</h3>
                <button onClick={() => setConcepts((c) => [...c, ""])} className="btn-outline h-8 text-xs"><Plus className="h-3.5 w-3.5" /> Add</button>
              </div>
              <div className="space-y-2">
                {concepts.map((c, i) => (
                  <div key={i} className="flex gap-2">
                    <input className="input" value={c} onChange={(e) => setConcepts((arr) => arr.map((x, j) => j === i ? e.target.value : x))} placeholder="Concept" />
                    <button onClick={() => setConcepts((arr) => arr.filter((_, j) => j !== i))} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
                {concepts.length === 0 && <p className="text-xs text-slate-400">No concepts yet.</p>}
              </div>
            </div>

            <div className="panel p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">CLI commands</h3>
                <button onClick={() => setCommands((c) => [...c, { id: uid("cmd"), command: "", description: "" }])} className="btn-outline h-8 text-xs"><Plus className="h-3.5 w-3.5" /> Add</button>
              </div>
              <div className="space-y-3">
                {commands.map((c, i) => (
                  <div key={c.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input className="input font-mono text-xs" value={c.command} onChange={(e) => setCommands((arr) => arr.map((x, j) => j === i ? { ...x, command: e.target.value } : x))} placeholder="command" />
                    <input className="input" value={c.description} onChange={(e) => setCommands((arr) => arr.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} placeholder="What it does" />
                    <button onClick={() => setCommands((arr) => arr.filter((_, j) => j !== i))} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
                {commands.length === 0 && <p className="text-xs text-slate-400">No commands yet.</p>}
              </div>
            </div>

            <div className="panel p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Curated resources</h3>
                <button onClick={() => setResources((r) => [...r, { id: uid("res"), type: "article", title: "", url: "" }])} className="btn-outline h-8 text-xs"><Plus className="h-3.5 w-3.5" /> Add</button>
              </div>
              <div className="space-y-3">
                {resources.map((r, i) => (
                  <div key={r.id} className="grid gap-2 sm:grid-cols-[110px_1fr_1fr_auto]">
                    <select className="input" value={r.type} onChange={(e) => setResources((arr) => arr.map((x, j) => j === i ? { ...x, type: e.target.value as ResourceType } : x))}>
                      {(["article", "video", "docs", "lab"] as ResourceType[]).map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <input className="input" value={r.title} onChange={(e) => setResources((arr) => arr.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} placeholder="Title" />
                    <input className="input" value={r.url} onChange={(e) => setResources((arr) => arr.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} placeholder="https://..." />
                    <button onClick={() => setResources((arr) => arr.filter((_, j) => j !== i))} className="btn-ghost text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
                {resources.length === 0 && <p className="text-xs text-slate-400">No resources yet.</p>}
              </div>
            </div>

            <button onClick={save} className="btn-primary w-full py-3"><Save className="h-4 w-4" /> Save study guide</button>
          </div>
        )}
      </div>
    </div>
  );
}
