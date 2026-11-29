"use client";

import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { PROJECT_IDEAS, type ProjectDifficulty } from "@/data/projects";
import { cn } from "@/lib/utils";
import { EmptyState, SectionHeader } from "./ui";

const levels: Array<ProjectDifficulty | "all"> = [
  "all",
  "Beginner",
  "Intermediate",
  "Advanced",
];

const difficultyStyles: Record<ProjectDifficulty, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Intermediate: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Advanced: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export function ProjectsManager() {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<ProjectDifficulty | "all">("all");

  const counts = useMemo(
    () => ({
      all: PROJECT_IDEAS.length,
      Beginner: PROJECT_IDEAS.filter((p) => p.difficulty === "Beginner").length,
      Intermediate: PROJECT_IDEAS.filter((p) => p.difficulty === "Intermediate").length,
      Advanced: PROJECT_IDEAS.filter((p) => p.difficulty === "Advanced").length,
    }),
    []
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return PROJECT_IDEAS.filter((project) => {
      if (level !== "all" && project.difficulty !== level) return false;
      if (!term) return true;
      return (
        project.title.toLowerCase().includes(term) ||
        project.description.toLowerCase().includes(term) ||
        project.tags.some((tag) => tag.toLowerCase().includes(term))
      );
    });
  }, [query, level]);

  return (
    <div>
      <SectionHeader
        title="Practice Projects"
        description="Curated cybersecurity builds shown on the public Projects page. Open any project to review its brief."
        action={
          <Link href="/projects" className="btn-outline h-9" target="_blank">
            View public page <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {levels.map((option) => (
          <div
            key={option}
            className="rounded-xl border border-slate-200/70 bg-white/60 px-3 py-2.5 text-center dark:border-white/10 dark:bg-white/[0.03]"
          >
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {counts[option as keyof typeof counts]}
            </p>
            <p className="text-[10px] uppercase tracking-wide text-slate-400">
              {option === "all" ? "Total" : option}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects, tags…"
            className="input pl-9"
            aria-label="Search projects"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {levels.map((option) => (
            <button
              key={option}
              onClick={() => setLevel(option)}
              className={cn("tab-pill", level === option && "tab-pill-active")}
            >
              {option === "all" ? "All levels" : option}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState>No projects match your filters.</EmptyState>
      ) : (
        <div className="space-y-2">
          {filtered.map((project) => (
            <div
              key={project.slug}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/70 bg-white/60 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <span className={cn("chip shrink-0", difficultyStyles[project.difficulty])}>
                {project.difficulty}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {project.title}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {project.description}
                </p>
              </div>
              <div className="hidden flex-wrap gap-1 md:flex">
                {project.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-slate-200/70 px-2 py-0.5 text-[10px] text-slate-500 dark:border-white/10 dark:text-slate-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <Link
                href={`/projects/${project.slug}`}
                target="_blank"
                className="btn-ghost h-8 shrink-0 px-2 text-xs"
              >
                Open <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
