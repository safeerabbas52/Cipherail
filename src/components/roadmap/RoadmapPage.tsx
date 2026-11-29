"use client";

import {
  ArrowRight,
  Check,
  ChevronDown,
  Circle,
  Flag,
  Network,
  Sparkles,
  Trophy,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
const RoadmapCanvas = dynamic(() => import("./RoadmapCanvas").then((m) => m.RoadmapCanvas), {
  ssr: false,
  loading: () => (
    <div className="flex h-[75vh] min-h-[560px] items-center justify-center rounded-2xl border border-dashed border-slate-300 text-sm text-slate-400 dark:border-slate-700">
      Loading roadmap…
    </div>
  ),
});
import { SeedCurriculumButton } from "./SeedCurriculumButton";
import { AuthGate } from "@/components/layout/AuthGate";
import { ROLE_LABELS, type CareerRole, type NodeStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const pills: Array<{ value: CareerRole | "all"; label: string; color: string }> = [
  { value: "all", label: "All", color: "bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900" },
  { value: "red", label: "Red Team", color: "bg-red-500 text-white" },
  { value: "blue", label: "Blue Team", color: "bg-blue-500 text-white" },
  { value: "cloud", label: "Cloud", color: "bg-violet-500 text-white" },
  { value: "grc", label: "GRC", color: "bg-emerald-500 text-white" },
];

const dot: Record<NodeStatus, string> = {
  pending: "bg-slate-300 dark:bg-slate-600",
  "in-progress": "bg-blue-500",
  done: "bg-emerald-500",
  skip: "bg-slate-400",
};

export function RoadmapPage() {
  const {
    phases, nodes, progress, roleFilter, setRoleFilter,
    setOnboardingOpen, openNode, challenges, goal,
  } = useData();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState<Record<string, boolean>>({ "phase-1": true });

  if (!user) {
    return (
      <AuthGate
        title="Sign in to view the roadmap"
        description="The full CIPHERAIL roadmap, study guides and progress tracking are available to members. Create a free account to unlock all 338 topics."
        reason="Sign in or create an account to view the roadmap."
      />
    );
  }

  const doneCount = nodes.filter((n) => progress[n.id] === "done").length;
  const percent = nodes.length ? Math.round((doneCount / nodes.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      {/* Hero */}
      <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-sky-50 to-amber-50 p-6 dark:border-slate-800 dark:from-[#111827] dark:via-[#111827] dark:to-[#1a2233] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="chip mb-3 bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
              <Sparkles className="mr-1 h-3 w-3" /> {goal ? `${goal === "generalist" ? "Generalist" : ROLE_LABELS[goal as CareerRole] ?? "Personalized"} path` : "2026 Edition"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Your Cyber Security <span className="bg-gradient-to-r from-sky-500 to-amber-500 bg-clip-text text-transparent">Career Roadmap</span>
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              A hands-on path from IT fundamentals to advanced red teaming, blue team defense, cloud security and beyond. Track progress, test yourself with AI quizzes, solve CTF labs and reference command cheatsheets — all in one place.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={() => setOnboardingOpen(true)} className="btn-primary">
                <Sparkles className="h-4 w-4" /> {user ? "Personalize path" : "Get started"}
              </button>
              <Link href="/challenges" className="btn-outline">
                <Flag className="h-4 w-4" /> Browse CTF labs <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid w-full shrink-0 grid-cols-3 gap-3 lg:w-auto">
            {[
              { label: "Topics", value: nodes.length, icon: Network, color: "text-sky-500" },
              { label: "Completed", value: doneCount, icon: Check, color: "text-emerald-500" },
              { label: "Progress", value: `${percent}%`, icon: Trophy, color: "text-amber-500" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-white/80 p-4 text-center dark:border-slate-700 dark:bg-slate-900/60">
                <s.icon className={cn("mx-auto mb-1 h-5 w-5", s.color)} />
                <p className="text-xl font-bold text-slate-900 dark:text-white">{s.value}</p>
                <p className="text-[11px] text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {nodes.length === 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-400/10">
          <div>
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Your roadmap is empty</p>
            <p className="mt-0.5 text-xs text-amber-900/70 dark:text-amber-100/70">
              Load the complete official roadmap.sh/cyber-security curriculum: 8 tracks, 338 topics, real study notes and curated links.
            </p>
          </div>
          <SeedCurriculumButton />
        </div>
      )}

      {/* Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Highlight track</span>
          {pills.map((p) => (
            <button
              key={p.value}
              onClick={() => setRoleFilter(p.value)}
              className={cn("tab-pill", roleFilter === p.value && "tab-pill-active")}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Core</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" /> Sub-topic</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-dashed border-slate-400" /> Optional</span>
        </div>
      </div>

      {/* Desktop canvas */}
      <div className="hidden md:block">
        <RoadmapCanvas />
      </div>

      {/* Mobile collapsible tree */}
      <div className="space-y-3 md:hidden">
        {phases.map((phase) => {
          const phaseNodes = nodes.filter((n) => n.phaseId === phase.id);
          const open = mobileOpen[phase.id] ?? false;
          return (
            <div key={phase.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
              <button
                onClick={() => setMobileOpen((m) => ({ ...m, [phase.id]: !open }))}
                className="flex w-full items-center gap-3 p-4 text-left"
              >
                <span className="h-8 w-1.5 rounded-full" style={{ backgroundColor: phase.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-900 dark:text-white">{phase.title}</span>
                  <span className="block truncate text-xs text-slate-500">{phase.subtitle}</span>
                </span>
                <ChevronDown className={cn("h-4 w-4 text-slate-400 transition-transform", open && "rotate-180")} />
              </button>
              {open && (
                <div className="border-t border-slate-100 px-3 py-2 dark:border-slate-800">
                  {phaseNodes.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => openNode(n.id)}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", dot[progress[n.id] ?? "pending"])} />
                      <span className={cn("min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200", progress[n.id] === "done" && "line-through opacity-60")}>
                        {n.title}
                      </span>
                      {n.tier === "core" && <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">Core</span>}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* CTA strip */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/challenges" className="card-hover flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300"><Flag className="h-5 w-5" /></span>
          <span>
            <span className="block text-sm font-bold text-slate-900 dark:text-white">{challenges.filter((c) => c.published).length} hands-on CTF labs</span>
            <span className="text-xs text-slate-500">Practice what you learn and earn points.</span>
          </span>
          <ArrowRight className="ml-auto h-4 w-4 text-slate-400" />
        </Link>
        <Link href="/cheatsheets" className="card-hover flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300"><Circle className="h-5 w-5" /></span>
          <span>
            <span className="block text-sm font-bold text-slate-900 dark:text-white">Command cheatsheets</span>
            <span className="text-xs text-slate-500">Nmap, Wireshark, Metasploit and more.</span>
          </span>
          <ArrowRight className="ml-auto h-4 w-4 text-slate-400" />
        </Link>
      </div>
    </div>
  );
}
