"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  ExternalLink,
  Flag,
  Loader2,
  MessageSquareText,
  NotebookPen,
  Pencil,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { QuizPanel } from "@/components/ai/QuizPanel";
import { Modal } from "@/components/ui/Modal";
import { submitBrokenLinkReport, saveNote, setNodeStatus } from "@/lib/firestore";
import { effectiveNodeRoles } from "@/lib/roadmap-roles";
import { ROLE_LABELS, STATUS_LABELS, TIER_LABELS, type NodeStatus, type Resource, type ResourceType } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "guide" | "quiz" | "resources" | "notes";

const statusStyles: Record<NodeStatus, string> = {
  pending: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  "in-progress": "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  done: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  skip: "bg-slate-200 text-slate-500 line-through dark:bg-slate-800 dark:text-slate-500",
};

const resourceIcons: Record<ResourceType, string> = {
  article: "📄",
  video: "🎥",
  docs: "📚",
  lab: "🧪",
};

export function TopicDrawer() {
  const { selectedNodeId, closeNode, nodeMap, progress, notes, challenges, requireAuth, askAiAboutTopic } = useData();
  const { isAdmin, user } = useAuth();
  const node = selectedNodeId ? nodeMap[selectedNodeId] : null;
  const [tab, setTab] = useState<Tab>("guide");
  const [statusBusy, setStatusBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteStatus, setNoteStatus] = useState<"idle" | "saving" | "saved">("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setTab("guide");
    setNoteDraft("");
  }, [selectedNodeId]);

  useEffect(() => {
    if (node && notes[node.id]) setNoteDraft(notes[node.id].content);
  }, [node?.id, notes]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!node) return null;

  const currentStatus = progress[node.id] ?? "pending";
  const linkedChallenges = challenges.filter((c) => c.linkedTopicId === node.id && c.published);
  const resources = node.studyGuide.resources;

  const changeStatus = async (next: NodeStatus) => {
    if (!requireAuth("Sign in to track your progress.")) return;
    setStatusBusy(true);
    const delta = next === "done" && currentStatus !== "done" ? 25 : currentStatus === "done" && next !== "done" ? -25 : 0;
    await setNodeStatus(user!.uid, node.id, next, delta).catch(console.error);
    setStatusBusy(false);
  };

  const submitReport = async () => {
    if (!requireAuth("Sign in to report an outdated link.")) return;
    setReportBusy(true);
    await submitBrokenLinkReport({
      nodeId: node.id,
      nodeTitle: node.title,
      resourceId: resources[0]?.id ?? "",
      resourceUrl: resources[0]?.url ?? "",
      reason: reportReason,
      reporterUid: user!.uid,
      reporterEmail: user!.email ?? "",
    });
    setReportBusy(false);
    setReportOpen(false);
    setReportReason("");
  };

  const onNoteChange = (value: string) => {
    setNoteDraft(value);
    setNoteStatus("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      if (!user) return;
      await saveNote(user.uid, node.id, value).catch(console.error);
      setNoteStatus("saved");
    }, 900);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] animate-fade-in" onClick={closeNode} />
      <aside className="fixed bottom-0 right-0 top-16 z-[55] flex w-full flex-col border-l border-slate-200 bg-white shadow-drawer dark:border-slate-800 dark:bg-[#111827] animate-slide-in sm:w-[520px] lg:w-[580px]">
        {/* Header */}
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className={cn("chip", node.tier === "core" ? "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300")}>
                  {TIER_LABELS[node.tier]}
                </span>
                {effectiveNodeRoles(node).map((r) => (
                  <span key={r} className="chip bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">{ROLE_LABELS[r]}</span>
                ))}
              </div>
              <h2 className="text-xl font-bold leading-tight text-slate-900 dark:text-white">{node.title}</h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{node.summary}</p>
            </div>
            <button onClick={closeNode} aria-label="Close topic" className="btn-ghost h-8 w-8 shrink-0 p-0">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                value={currentStatus}
                onChange={(e) => changeStatus(e.target.value as NodeStatus)}
                disabled={statusBusy}
                className={cn("appearance-none rounded-lg border-0 py-1.5 pl-3 pr-8 text-xs font-semibold outline-none", statusStyles[currentStatus])}
              >
                {(Object.keys(STATUS_LABELS) as NodeStatus[]).map((s) => (
                  <option key={s} value={s} className="bg-white text-slate-900 dark:bg-slate-800 dark:text-white">{STATUS_LABELS[s]}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2" />
            </div>
            <button onClick={() => setReportOpen(true)} className="btn-outline h-8 px-2.5 text-xs" title="Report outdated or broken link">
              <Flag className="h-3.5 w-3.5" /> Report broken link
            </button>
            {isAdmin && (
              <Link href={`/admin?tab=nodes&edit=${node.id}`} className="btn-outline h-8 px-2.5 text-xs text-amber-700 dark:text-amber-400">
                <Pencil className="h-3.5 w-3.5" /> Edit topic
              </Link>
            )}
            <button onClick={() => askAiAboutTopic(node.title)} className="btn-amber ml-auto h-8 px-2.5 text-xs">
              <MessageSquareText className="h-3.5 w-3.5" /> Ask AI
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-200 px-4 dark:border-slate-800">
          {([
            ["guide", "Study Guide", BookOpen],
            ["quiz", "Knowledge Check", CircleHelp],
            ["resources", "Resources", ExternalLink],
            ["notes", "My Notes", NotebookPen],
          ] as Array<[Tab, string, typeof BookOpen]>).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold transition-colors",
                tab === key
                  ? "border-sky-500 text-sky-600 dark:text-sky-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {tab === "guide" && (
            <div className="space-y-6">
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <BookOpen className="h-4 w-4 text-sky-500" /> Overview
                </h3>
                <div className="prose-cyber">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{node.studyGuide.overview}</ReactMarkdown>
                </div>
              </section>

              {node.studyGuide.realWorld && (
                <section className="rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-500/20 dark:bg-sky-500/10">
                  <h3 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-sky-900 dark:text-sky-200">
                    <Sparkles className="h-4 w-4" /> Real-world relevance
                  </h3>
                  <p className="text-[13px] leading-6 text-sky-900/80 dark:text-sky-100/80">{node.studyGuide.realWorld}</p>
                </section>
              )}

              {node.studyGuide.keyConcepts.length > 0 && (
                <section>
                  <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Key concepts</h3>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {node.studyGuide.keyConcepts.map((c, i) => (
                      <li key={i} className="flex items-start gap-2 rounded-lg border border-slate-200 p-2.5 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> {c}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {node.studyGuide.commands.length > 0 && (
                <section>
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <Terminal className="h-4 w-4 text-amber-500" /> CLI examples
                  </h3>
                  <div className="space-y-3">
                    {node.studyGuide.commands.map((c, i) => (
                      <CommandBlock key={i} command={c.command} description={c.description} />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {tab === "quiz" && <QuizPanel topicId={node.id} topicTitle={node.title} />}

          {tab === "resources" && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Curated free resources</h3>
                <div className="space-y-2">
                  {resources.map((r) => (
                    <ResourceRow key={r.id} resource={r} />
                  ))}
                  {resources.length === 0 && <p className="text-sm text-slate-400">No resources added yet.</p>}
                </div>
              </div>
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Linked challenges</h3>
                {linkedChallenges.length === 0 ? (
                  <p className="text-sm text-slate-400">No CTF challenges linked to this topic yet.</p>
                ) : (
                  <div className="space-y-2">
                    {linkedChallenges.map((c) => (
                      <Link key={c.id} href={`/challenges?challenge=${c.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:border-amber-400 dark:border-slate-700">
                        <Flag className="h-4 w-4 text-amber-500" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">{c.title}</span>
                          <span className="text-xs text-slate-500">{c.difficulty} · {c.points} points</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "notes" && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Private notes</h3>
                <span className="text-[11px] text-slate-400">
                  {!user ? "Sign in to save" : noteStatus === "saving" ? "Saving..." : noteStatus === "saved" ? "Saved" : "Autosaves as you type"}
                </span>
              </div>
              <textarea
                value={noteDraft}
                onChange={(e) => onNoteChange(e.target.value)}
                onFocus={() => requireAuth("Sign in to write private notes.")}
                placeholder="Write your own notes, commands and reminders for this topic. Markdown is supported..."
                className="input min-h-[320px] resize-y font-mono text-xs leading-6"
              />
              <p className="mt-2 text-[11px] text-slate-400">Only you (and admins for support) can read these notes.</p>
            </div>
          )}
        </div>
      </aside>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report an outdated link" className="max-w-md">
        <div className="space-y-4 p-6">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Reporting a resource in <strong>{node.title}</strong>. An admin will review it.
          </p>
          <div>
            <label className="label">What's wrong?</label>
            <textarea rows={4} value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="input" placeholder="e.g. This link is a 404 / the content is outdated" />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setReportOpen(false)} className="btn-outline">Cancel</button>
            <button onClick={submitReport} disabled={!reportReason.trim() || reportBusy} className="btn-primary">
              {reportBusy && <Loader2 className="h-4 w-4 animate-spin" />} Submit report
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function CommandBlock({ command, description }: { command: string; description: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2 bg-slate-900 px-3 py-2">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] text-amber-300">{command}</code>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(command);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="shrink-0 text-slate-400 hover:text-white"
          title="Copy command"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>
      <p className="bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:bg-slate-900 dark:text-slate-400">{description}</p>
    </div>
  );
}

function ResourceRow({ resource }: { resource: Resource }) {
  return (
    <a href={resource.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-sky-300 hover:bg-sky-50/50 dark:border-slate-700 dark:hover:border-sky-500/40 dark:hover:bg-sky-500/5">
      <span className="text-xl">{resourceIcons[resource.type]}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">{resource.title}</span>
        <span className="text-[11px] uppercase tracking-wide text-slate-400">{resource.type}</span>
      </span>
      <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
    </a>
  );
}
