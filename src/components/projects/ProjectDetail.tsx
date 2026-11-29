"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useMemo } from "react";
import { useData } from "@/components/providers/DataProvider";
import { visibleProjects } from "@/lib/projects";
import { cn } from "@/lib/utils";

const difficultyStyles: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Intermediate: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Advanced: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export function ProjectDetail({ slug }: { slug: string }) {
  const { projects } = useData();
  const catalogue = useMemo(() => visibleProjects(projects), [projects]);
  const project = catalogue.find((item) => item.id === slug);

  if (!project) {
    return (
      <div className="mx-auto max-w-[1000px] px-4 py-16 sm:px-6">
        <div className="panel p-12 text-center">
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Project not found</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            This project may have been removed or unpublished.
          </p>
          <Link href="/projects" className="btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" /> All projects
          </Link>
        </div>
      </div>
    );
  }

  const index = catalogue.findIndex((item) => item.id === project.id);
  const next = catalogue[(index + 1) % catalogue.length];

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6">
      <Link
        href="/projects"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-sky-500 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All projects
      </Link>

      <header className="panel mb-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("chip", difficultyStyles[project.difficulty])}>{project.difficulty}</span>
          {project.tags.map((tag) => (
            <span key={tag} className="chip bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
              {tag}
            </span>
          ))}
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {project.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-400">
          {project.description}
        </p>
      </header>

      <article className="panel p-6 sm:p-8">
        {project.content ? (
          <div className="prose-cyber" dangerouslySetInnerHTML={{ __html: project.content }} />
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No brief has been written for this project yet.
          </p>
        )}
      </article>

      {project.resources.length > 0 && (
        <section className="panel mt-6 p-6 sm:p-8">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Resources</h2>
          <ul className="mt-3 space-y-2">
            {project.resources.map((resource) => (
              <li key={resource.id || resource.url}>
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 hover:underline dark:text-sky-400"
                >
                  {resource.title || resource.url} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <Link href="/projects" className="btn-outline">
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
        {next && next.id !== project.id && (
          <Link href={`/projects/${next.id}`} className="btn-primary">
            Next: {next.title}
          </Link>
        )}
      </div>
    </div>
  );
}
