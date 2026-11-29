import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Clock3 } from "lucide-react";
import { PROJECT_IDEAS } from "@/data/projects";
import details from "@/data/project-details.json";
import { cn } from "@/lib/utils";

const difficultyStyles: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Intermediate: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Advanced: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export function generateStaticParams() {
  return PROJECT_IDEAS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = PROJECT_IDEAS.find((p) => p.slug === slug);
  return {
    title: project ? `${project.title} — CIPHERAIL Projects` : "Project — CIPHERAIL",
    description: project?.description,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = PROJECT_IDEAS.find((p) => p.slug === slug);
  if (!project) notFound();

  const html = (details as Record<string, string>)[slug] ?? "";
  const index = PROJECT_IDEAS.findIndex((p) => p.slug === slug);
  const next = PROJECT_IDEAS[(index + 1) % PROJECT_IDEAS.length];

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
        <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" /> Self-paced build
          </span>
          <a
            href={`https://roadmap.sh/projects/${project.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-sky-500 hover:underline"
          >
            Original on roadmap.sh <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <article className="panel p-6 sm:p-8">
        {html ? (
          <div className="prose-cyber" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            The full brief for this project could not be loaded. Open it on roadmap.sh for the
            complete instructions.
          </p>
        )}
      </article>

      <div className="mt-6 flex items-center justify-between gap-3">
        <Link href="/projects" className="btn-outline">
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
        <Link href={`/projects/${next.slug}`} className="btn-primary">
          Next: {next.title}
        </Link>
      </div>
    </div>
  );
}
