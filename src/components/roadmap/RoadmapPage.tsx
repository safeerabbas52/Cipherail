"use client";

import {
  ArrowRight,
  Check,
  ChevronDown,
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
    <div className="flex h-[75vh] min-h-[560px] items-center justify-center rounded-2xl border border-dashed border-slate-300/60 text-sm text-slate-400 backdrop-blur-md dark:border-slate-700/60">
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
  "in-progress": "bg-sky-500 shadow-sm shadow-sky-500/50",
  done: "bg-emerald-500 shadow-sm shadow-emerald-500/50",
  skip: "bg-slate-400",
};

export function RoadmapPage() {
  const {
    phases, nodes, progress, roleFilter, setRoleFilter,
    setOnboardingOpen, openNode, goal,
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
      <section className="panel relative mb-8 overflow-hidden p-6 sm:p-10">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl pointer-events-none dark:bg-sky-400/5" />
        <div className="absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl pointer-events-none dark:bg-amber-400/5" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="chip mb-4 bg-amber-400/15 text-amber-600 border border-amber-400/30 dark:text-amber-300">
              <Sparkles className="mr-1 h-3 w-3" /> {goal ? `${goal === "generalist" ? "Generalist" : ROLE_LABELS[goal as CareerRole] ?? "Personalized"} path` : "2026 Edition"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Your Cyber Security <span className="bg-gradient-to-r from-sky-500 via-blue-500 to-amber-500 bg-clip-text text-transparent">Career Roadmap</span>
            </h1>
            <p className="mt-3.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              A hands-on path from IT fundamentals to advanced red teaming, blue team defense, cloud security and beyond. Track progress, test yourself with AI quizzes, solve CTF labs and reference command cheatsheets — all in one place.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => setOnboardingOpen(true)} className="btn-primary">
                <Sparkles className="h-4 w-4" /> {user ? "Personalize path" : "Get started"}
              </button>
              <Link href="/challenges" className="btn-outline">
                <Flag className="h-4 w-4" /> Browse CTF labs <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid w-full shrink-0 grid-cols-3 gap-3.5 lg:w-auto">
            {[
              { label: "Topics", value: nodes.length, icon: Network, color: "text-sky-500" },
              { label: "Completed", value: doneCount, icon: Check, color: "text-emerald-500" },
              { label: "Progress", value: `${percent}%`, icon: Trophy, color: "text-amber-500" },
            ].map((s) => (
              <div key={s.label} className="panel card-hover p-4 text-center flex flex-col items-center justify-center">
                <s.icon className={cn("mx-auto mb-1.5 h-5 w-5", s.color)} />
                <p className="text-xl font-bold text-slate-900 dark:text-white">{s.value}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {nodes.length === 0 && (
        <div className="panel mb-6 flex flex-wrap items-center justify-between gap-4 border-amber-400/30 bg-amber-500/5 p-5">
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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Highlight track</span>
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
        <div className="glass flex items-center gap-4 px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" /> Core</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" /> Sub-topic</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-dashed border-slate-400" /> Optional</span>
        </div>
      </div>

      {/* Desktop canvas */}
      <div className="panel overflow-hidden p-2 hidden md:block">
        <RoadmapCanvas />
      </div>

      {/* Mobile collapsible tree */}
      <div className="space-y-3 md:hidden">
        {phases.map((phase) => {
          const phaseNodes = nodes.filter((n) => n.phaseId === phase.id);
          const open = mobileOpen[phase.id] ?? false;
          return (
            <div key={phase.id} className="panel overflow-hidden">
              <button
                onClick={() => setMobileOpen((m) => ({ ...m, [phase.id]: !open }))}
                className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/50"
              >
                <span className="h-8 w-1.5 rounded-full shadow-sm" style={{ backgroundColor: phase.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-900 dark:text-white">{phase.title}</span>
                  <span className="block truncate text-xs text-slate-500">{phase.subtitle}</span>
                </span>
                <ChevronDown className={cn("h-4 w-4 text-slate-400 transition-transform duration-200", open && "rotate-180")} />
              </button>
              {open && (
                <div className="border-t border-slate-200/60 px-3 py-2 dark:border-slate-800/60 space-y-1">
                  {phaseNodes.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => openNode(n.id)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                    >
                      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", dot[progress[n.id] ?? "pending"])} />
                      <span className={cn("min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200", progress[n.id] === "done" && "line-through opacity-60")}>
                        {n.title}
                      </span>
                      {n.tier === "core" && <span className="chip bg-amber-400/15 text-amber-700 dark:text-amber-300">Core</span>}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

