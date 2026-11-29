"use client";

import { ArrowRight, Database, Flag, FolderKanban, Link2, Network, Sparkles, Terminal, Users } from "lucide-react";
import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { seedDatabase } from "@/lib/firestore";
import { Notice, SectionHeader } from "./ui";

type Target = "nodes" | "guides" | "challenges" | "content" | "projects" | "reports" | "users" | "backup" | "ai";

export function OverviewManager({ onNavigate }: { onNavigate: (tab: Target) => void }) {
  const { nodes, phases, edges, challenges, cheatsheets, projects, briefings, reports, announcements } = useData();
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState("");

  const seed = async () => {
    setSeeding(true);
    setMessage("");
    try {
      const result = await seedDatabase();
      setMessage(`Seeded ${result.nodes} topics, ${result.edges} connections, ${result.phases} phases, ${result.challenges} challenges and ${result.cheatsheets} cheatsheets.`);
    } catch (error) {
      setMessage(`Seed failed: ${(error as Error).message}`);
    } finally {
      setSeeding(false);
    }
  };

  const cards = [
    { label: "Roadmap phases", value: phases.length, icon: Network, tab: "nodes" as Target, color: "text-amber-500" },
    { label: "Roadmap topics", value: nodes.length, icon: Sparkles, tab: "nodes" as Target, color: "text-sky-500" },
    { label: "Node connections", value: edges.length, icon: Link2, tab: "nodes" as Target, color: "text-violet-500" },
    { label: "CTF challenges", value: challenges.length, icon: Flag, tab: "challenges" as Target, color: "text-rose-500" },
    { label: "Cheatsheets", value: cheatsheets.length, icon: Terminal, tab: "content" as Target, color: "text-emerald-500" },
    { label: "Briefings", value: briefings.length, icon: Database, tab: "content" as Target, color: "text-blue-500" },
    { label: "Practice projects", value: projects.length, icon: FolderKanban, tab: "projects" as Target, color: "text-cyan-500" },
    { label: "Open reports", value: reports.filter((r) => r.status === "open").length, icon: Link2, tab: "reports" as Target, color: "text-orange-500" },
    { label: "Announcements", value: announcements.length, icon: Users, tab: "settings" as Target, color: "text-indigo-500" },
  ];

  return (
    <div>
      <SectionHeader title="Platform overview" description="A quick pulse on your curriculum and community activity." />

      {message && <Notice kind={message.startsWith("Seeded") ? "success" : "error"}>{message}</Notice>}

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-500/20 dark:bg-amber-400/10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
              <Sparkles className="h-4 w-4" /> Seed default 2026 curriculum
            </h3>
            <p className="mt-1 text-xs text-amber-900/70 dark:text-amber-100/70">
              Populates the complete official roadmap.sh/cyber-security graph: 8 tracks, 338 topics with real study notes and resources, 345 connections, 3 CTF labs and 6 cheatsheets.
            </p>
          </div>
          <button onClick={seed} disabled={seeding} className="btn-amber">
            {seeding && <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />}
            Seed default roadmap data
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button key={c.label} onClick={() => onNavigate(c.tab)} className="card-hover rounded-xl border border-slate-200 bg-white p-4 text-left dark:border-slate-800 dark:bg-[#111827]">
              <Icon className={c.color + " mb-2 h-5 w-5"} />
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{c.value}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                {c.label} <ArrowRight className="ml-auto h-3 w-3" />
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="panel p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick actions</h3>
          <div className="mt-3 space-y-2">
            <button onClick={() => onNavigate("nodes")} className="btn-outline w-full justify-between">Add or reorder roadmap nodes <ArrowRight className="h-4 w-4" /></button>
            <button onClick={() => onNavigate("challenges")} className="btn-outline w-full justify-between">Create a new CTF challenge <ArrowRight className="h-4 w-4" /></button>
            <button onClick={() => onNavigate("projects")} className="btn-outline w-full justify-between">Add or edit practice projects <ArrowRight className="h-4 w-4" /></button>
            <button onClick={() => onNavigate("users")} className="btn-outline w-full justify-between">Manage users and roles <ArrowRight className="h-4 w-4" /></button>
            <button onClick={() => onNavigate("ai")} className="btn-outline w-full justify-between">Tune Gemini guardrails & quotas <ArrowRight className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="panel p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Getting started</h3>
          <ol className="mt-3 space-y-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
            <li>1. Seed the default curriculum (if your database is empty).</li>
            <li>2. Edit any topic from the Roadmap & Nodes tab or inline on the roadmap.</li>
            <li>3. Publish CTF challenges and cheatsheets.</li>
            <li>4. Set your own account role to <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">admin</code> in Firestore users if you haven't already.</li>
            <li>5. Export a JSON backup before making bulk changes.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
