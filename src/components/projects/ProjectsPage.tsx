"use client";

import Link from "next/link";
import { ArrowRight, FolderKanban, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { ProjectDifficulty } from "@/data/projects";
import { useData } from "@/components/providers/DataProvider";
import { visibleProjects } from "@/lib/projects";
import { cn } from "@/lib/utils";

const difficulties: Array<ProjectDifficulty | "all"> = [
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

export function ProjectsPage() {
  const { projects } = useData();
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<ProjectDifficulty | "all">("all");

  const catalogue = useMemo(() => visibleProjects(projects), [projects]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return catalogue.filter((project) => {
      if (difficulty !== "all" && project.difficulty !== difficulty) return false;
      if (!term) return true;
      return (
        project.title.toLowerCase().includes(term) ||
        project.description.toLowerCase().includes(term) ||
        project.tags.some((tag) => tag.toLowerCase().includes(term))
      );
    });
  }, [catalogue, query, difficulty]);

  const counts = useMemo(
    () => ({
      all: catalogue.length,
      Beginner: catalogue.filter((p) => p.difficulty === "Beginner").length,
      Intermediate: catalogue.filter((p) => p.difficulty === "Intermediate").length,
      Advanced: catalogue.filter((p) => p.difficulty === "Advanced").length,
    }),
    [catalogue]
  );

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      <section className="panel mb-6 overflow-hidden p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="chip mb-3 bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
              <FolderKanban className="mr-1 h-3 w-3" /> Build to learn
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Practice{" "}
              <span className="bg-gradient-to-r from-sky-500 to-amber-500 bg-clip-text text-transparent">
                Projects
              </span>
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              {catalogue.length} hands-on cybersecurity projects — DNS, SSH, firewalls, backups,
              log analysis, monitoring and hardened deployments. Build them to prove your skills.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {difficulties.map((level) => (
              <div key={level} className="rounded-xl border border-slate-200/70 px-3 py-2 text-center dark:border-white/10">
                <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                  {counts[level as keyof typeof counts]}
                </p>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">
                  {level === "all" ? "Total" : level}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="panel mb-6 flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects…"
            className="input pl-9"
            aria-label="Search projects"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {difficulties.map((level) => (
            <button
              key={level}
              onClick={() => setDifficulty(level)}
              className={cn("tab-pill", difficulty === level && "tab-pill-active")}
            >
              {level === "all" ? "All levels" : level}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel p-14 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No projects match your filters</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Try another keyword or difficulty.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="panel card-hover group flex flex-col p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn("chip", difficultyStyles[project.difficulty])}>
                  {project.difficulty}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-sky-500" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                {project.title}
              </h3>
              <p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-600 dark:text-slate-400">
                {project.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="rounded-full border border-slate-200/70 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:border-white/10 dark:text-slate-400">
                    {tag}
                  </span>
                ))}
              </div>
              <span className="mt-auto pt-4 text-[11px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
                View project
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
