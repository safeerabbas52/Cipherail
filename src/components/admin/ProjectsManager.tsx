"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Code2,
  Eye,
  EyeOff,
  FolderKanban,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { removeDoc, saveProject } from "@/lib/firestore";
import { STATIC_PROJECTS, slugify } from "@/lib/projects";
import type { Difficulty, Project, Resource } from "@/lib/types";
import { cn, uid } from "@/lib/utils";
import { EmptyState, Field, Notice, SectionHeader } from "./ui";

const difficulties: Difficulty[] = ["Beginner", "Intermediate", "Advanced"];

const difficultyStyles: Record<Difficulty, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Intermediate: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Advanced: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

/** Adds line breaks between tags so long scraped HTML is editable. */
function prettyHtml(html: string): string {
  return html.replace(/></g, ">\n<");
}

const blank = (order: number): Project => ({
  id: "",
  title: "",
  difficulty: "Beginner",
  description: "",
  tags: [],
  content: "",
  resources: [],
  published: false,
  order,
});

export function ProjectsManager() {
  const { projects } = useData();
  const [form, setForm] = useState<Project | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [tagText, setTagText] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [query, setQuery] = useState("");
  const [seeding, setSeeding] = useState(false);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return projects;
    return projects.filter(
      (project) =>
        project.title.toLowerCase().includes(term) ||
        project.id.toLowerCase().includes(term) ||
        project.tags.some((tag) => tag.toLowerCase().includes(term))
    );
  }, [projects, query]);

  const openNew = () => {
    setForm(blank(projects.length));
    setTagText("");
    setIsNew(true);
    setPreview(false);
    setError("");
  };

  const openEdit = (project: Project) => {
    setForm({
      ...project,
      content: prettyHtml(project.content),
      tags: [...project.tags],
      resources: project.resources.map((r) => ({ ...r })),
    });
    setTagText(project.tags.join(", "));
    setIsNew(false);
    setPreview(false);
    setError("");
  };

  const close = () => {
    setForm(null);
    setError("");
  };

  const save = async () => {
    if (!form) return;
    const title = form.title.trim();
    if (!title) return setError("A title is required.");
    const id = isNew ? slugify(form.id || title) : form.id;
    if (!id) return setError("A valid URL slug is required.");

    const tags = tagText
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    setBusy(true);
    try {
      await saveProject({
        ...form,
        id,
        title,
        description: form.description.trim(),
        tags,
        resources: form.resources.filter((resource) => resource.url.trim()),
      });
      setNotice(`"${title}" saved.`);
      setTimeout(() => setNotice(""), 4000);
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this project.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (project: Project) => {
    if (!confirm(`Delete "${project.title}"? This cannot be undone.`)) return;
    try {
      await removeDoc("projects", project.id);
      setNotice(`"${project.title}" deleted.`);
      setTimeout(() => setNotice(""), 4000);
    } catch (err) {
      setNotice("");
      setError(err instanceof Error ? err.message : "Could not delete this project.");
    }
  };

  const seed = async () => {
    setSeeding(true);
    try {
      for (const project of STATIC_PROJECTS) {
        await saveProject(project);
      }
      setNotice(`Imported ${STATIC_PROJECTS.length} starter projects.`);
      setTimeout(() => setNotice(""), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import projects.");
    } finally {
      setSeeding(false);
    }
  };

  const update = (patch: Partial<Project>) => setForm((current) => (current ? { ...current, ...patch } : current));

  const updateResource = (index: number, patch: Partial<Resource>) =>
    setForm((current) =>
      current
        ? { ...current, resources: current.resources.map((r, i) => (i === index ? { ...r, ...patch } : r)) }
        : current
    );

  return (
    <div>
      <SectionHeader
        title="Practice Projects"
        description="Create, edit, publish or delete the cybersecurity projects shown on the public Projects page."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/projects" className="btn-outline h-9" target="_blank">
              Public page <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <button onClick={openNew} className="btn-primary h-9">
              <Plus className="h-4 w-4" /> New project
            </button>
          </div>
        }
      />

      {notice && <Notice kind="success">{notice}</Notice>}
      {error && !form && <Notice kind="error">{error}</Notice>}

      {projects.length === 0 ? (
        <EmptyState>
          <p>No projects in Firestore yet.</p>
          <button onClick={seed} disabled={seeding} className="btn-primary mt-4">
            {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderKanban className="h-4 w-4" />}
            Import the {STATIC_PROJECTS.length} starter projects
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search projects…"
                className="input pl-9"
                aria-label="Search projects"
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {projects.filter((p) => p.published).length} published · {projects.length} total
            </p>
          </div>

          <div className="space-y-2">
            {filtered.map((project) => (
              <div
                key={project.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/70 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <span className={cn("chip shrink-0", difficultyStyles[project.difficulty])}>
                  {project.difficulty}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {project.title}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    /projects/{project.id} · {project.tags.length} tags ·{" "}
                    {project.content ? `${project.content.length.toLocaleString()} chars` : "no brief"} ·{" "}
                    {project.published ? "Published" : "Draft"}
                  </p>
                </div>
                <button onClick={() => openEdit(project)} className="btn-outline h-8 text-xs">
                  Edit
                </button>
                <button
                  onClick={async () => {
                    try {
                      await saveProject({ ...project, published: !project.published });
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Could not update visibility.");
                    }
                  }}
                  className="btn-outline h-8 text-xs"
                >
                  {project.published ? "Unpublish" : "Publish"}
                </button>
                <Link
                  href={`/projects/${project.id}`}
                  target="_blank"
                  className="btn-ghost h-8 w-8 p-0"
                  aria-label="Preview project"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <button
                  onClick={() => remove(project)}
                  className="btn-ghost h-8 w-8 p-0 text-red-500"
                  aria-label="Delete project"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {filtered.length === 0 && <EmptyState>No projects match your search.</EmptyState>}
          </div>
        </>
      )}

      <Modal
        open={!!form}
        onClose={close}
        title={isNew ? "New project" : "Edit project"}
        className="max-w-4xl"
      >
        {form && (
          <div className="space-y-5 p-6">
            {error && <Notice kind="error">{error}</Notice>}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title">
                <input
                  className="input"
                  value={form.title}
                  onChange={(event) => {
                    const title = event.target.value;
                    update({ title, ...(isNew ? { id: slugify(title) } : {}) });
                  }}
                />
              </Field>
              <Field label="URL slug" hint={isNew ? "Used in /projects/<slug>" : "Slugs cannot be changed after creation."}>
                <input
                  className="input font-mono"
                  value={form.id}
                  disabled={!isNew}
                  onChange={(event) => update({ id: slugify(event.target.value) })}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Difficulty">
                <select
                  className="input"
                  value={form.difficulty}
                  onChange={(event) => update({ difficulty: event.target.value as Difficulty })}
                >
                  {difficulties.map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </select>
              </Field>
              <Field label="Tags" hint="Comma separated">
                <input
                  className="input"
                  value={tagText}
                  onChange={(event) => setTagText(event.target.value)}
                  placeholder="linux, hardening, ssh"
                />
              </Field>
              <Field label="Order">
                <input
                  type="number"
                  className="input"
                  value={form.order}
                  onChange={(event) => update({ order: Number(event.target.value) })}
                />
              </Field>
            </div>

            <Field label="Short description">
              <textarea
                rows={2}
                className="input"
                value={form.description}
                onChange={(event) => update({ description: event.target.value })}
              />
            </Field>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="label mb-0">Project brief (HTML)</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPreview((value) => !value)}
                    className="btn-outline h-8 text-xs"
                  >
                    {preview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {preview ? "Edit HTML" : "Preview"}
                  </button>
                  <button
                    onClick={() =>
                      update({
                        content:
                          form.content +
                          '\n<h2>Requirements</h2>\n<p>Describe what the learner must build.</p>\n<ul>\n  <li><p>First requirement</p></li>\n</ul>',
                      })
                    }
                    className="btn-outline h-8 text-xs"
                  >
                    <Code2 className="h-3.5 w-3.5" /> Insert template
                  </button>
                </div>
              </div>
              {preview ? (
                <div className="max-h-[380px] overflow-auto rounded-xl border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  {form.content ? (
                    <div className="prose-cyber" dangerouslySetInnerHTML={{ __html: form.content }} />
                  ) : (
                    <p className="text-sm text-slate-500">Nothing to preview yet.</p>
                  )}
                </div>
              ) : (
                <textarea
                  rows={14}
                  className="input font-mono text-xs leading-6"
                  value={form.content}
                  onChange={(event) => update({ content: event.target.value })}
                  placeholder="<h2>Requirements</h2><p>…</p>"
                />
              )}
              <p className="mt-1 text-[11px] text-slate-400">
                Allowed: headings, paragraphs, lists, code blocks, tables, images, links.
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="label mb-0">Reference links</span>
                <button
                  onClick={() =>
                    update({ resources: [...form.resources, { id: uid("res"), type: "docs", title: "", url: "" }] })
                  }
                  className="btn-outline h-8 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add link
                </button>
              </div>
              {form.resources.length === 0 ? (
                <p className="text-xs text-slate-400">No extra links attached.</p>
              ) : (
                <div className="space-y-2">
                  {form.resources.map((resource, index) => (
                    <div key={resource.id} className="flex flex-col gap-2 sm:flex-row">
                      <input
                        className="input"
                        placeholder="Title"
                        value={resource.title}
                        onChange={(event) => updateResource(index, { title: event.target.value })}
                      />
                      <input
                        className="input font-mono text-xs"
                        placeholder="https://…"
                        value={resource.url}
                        onChange={(event) => updateResource(index, { url: event.target.value })}
                      />
                      <button
                        onClick={() =>
                          update({ resources: form.resources.filter((_, i) => i !== index) })
                        }
                        className="btn-ghost text-red-500"
                        aria-label="Remove link"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(event) => update({ published: event.target.checked })}
              />
              Publish this project (visible to everyone)
            </label>

            <div className="flex justify-end gap-2">
              <button onClick={close} className="btn-outline">
                Cancel
              </button>
              <button onClick={save} disabled={busy} className="btn-primary">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save project
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
