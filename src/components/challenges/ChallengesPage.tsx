"use client";

import {
  AlertCircle,
  Check,
  ChevronRight,
  Flag,
  Lightbulb,
  Loader2,
  Search,
  Sparkles,
  Terminal,
  Trophy,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { authedPost } from "@/lib/api-client";
import type { CtfChallenge, Difficulty } from "@/lib/types";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "solved" | "unsolved";
type Feedback = { kind: "success" | "error" | "info"; text: string };
interface FlagResponse {
  correct: boolean;
  alreadySolved?: boolean;
  points?: number;
}

const CTF_DOMAINS = ["Web", "Reverse Engineering", "Cryptography", "Forensics"] as const;

const difficultyOptions: Array<Difficulty | "all"> = [
  "all",
  "Beginner",
  "Intermediate",
  "Advanced",
];

const difficultyStyles: Record<Difficulty, string> = {
  Beginner:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Intermediate:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Advanced: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};


export function ChallengesPage() {
  const {
    challenges,
    phases,
    solvedChallenges,
    nodeMap,
    openNode,
    requireAuth,
    setAiPanelOpen,
  } = useData();
  const { user } = useAuth();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [domain, setDomain] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [activeId, setActiveId] = useState<string | null>(null);

  const published = useMemo(
    () =>
      challenges
        .filter((c) => c.published)
        .slice()
        .sort((a, b) => a.order - b.order),
    [challenges]
  );

  const solvedCount = published.filter((c) => solvedChallenges[c.id]).length;
  const pointsEarned = Object.values(solvedChallenges).reduce(
    (sum, s) => sum + (s.points ?? 0),
    0
  );

  // Deep link support: /challenges?challenge=<id> opens that lab automatically.
  const challengeParam = searchParams.get("challenge");
  useEffect(() => {
    if (!challengeParam) return;
    if (published.some((c) => c.id === challengeParam)) setActiveId(challengeParam);
  }, [challengeParam, published]);

  const domainOf = (c: CtfChallenge) => {
    if (c.domain) return c.domain;
    const node = c.linkedTopicId ? nodeMap[c.linkedTopicId] : undefined;
    const phase = node ? phases.find((p) => p.id === node.phaseId) : undefined;
    const title = (phase?.title ?? "").toLowerCase();
    if (title.includes("network") || title.includes("operating")) return "Forensics";
    if (title.includes("programming")) return "Reverse Engineering";
    if (title.includes("security")) return "Web";
    return "Web";
  };

  const filtered = useMemo(
    () =>
      published.filter((c) => {
        if (query && !c.title.toLowerCase().includes(query.toLowerCase())) {
          return false;
        }
        if (difficulty !== "all" && c.difficulty !== difficulty) return false;
        if (domain !== "all" && domainOf(c) !== domain) return false;
        const solved = Boolean(solvedChallenges[c.id]);
        if (statusFilter === "solved" && !solved) return false;
        if (statusFilter === "unsolved" && solved) return false;
        return true;
      }),
    [published, query, difficulty, domain, statusFilter, solvedChallenges, nodeMap, phases]
  );

  const activeChallenge = activeId
    ? published.find((c) => c.id === activeId) ?? null
    : null;

  const clearFilters = () => {
    setQuery("");
    setDifficulty("all");
    setDomain("all");
    setStatusFilter("all");
  };

  return (
    <>
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
        {/* Hero */}
        <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-sky-50 to-amber-50 p-6 dark:border-slate-800 dark:from-[#111827] dark:via-[#111827] dark:to-[#1a2233] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="chip mb-3 bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                <Terminal className="mr-1 h-3 w-3" /> Hands-on labs
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Capture the Flag{" "}
                <span className="bg-gradient-to-r from-sky-500 to-amber-500 bg-clip-text text-transparent">
                  Challenges
                </span>
              </h1>
              <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
                Put your skills to the test in safe, guided CTF labs. Work through
                realistic scenarios, collect hints when you get stuck, and capture
                the flag to earn points — all tied to the topics on your roadmap.
              </p>
              {!user && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Sign in to submit flags and save your progress.
                </p>
              )}
            </div>

            <div className="grid w-full shrink-0 grid-cols-3 gap-3 lg:w-auto">
              {[
                {
                  label: "Total labs",
                  value: published.length,
                  icon: Flag,
                  color: "text-sky-500",
                },
                {
                  label: "Solved",
                  value: solvedCount,
                  icon: Check,
                  color: "text-emerald-500",
                },
                {
                  label: "Points earned",
                  value: pointsEarned,
                  icon: Trophy,
                  color: "text-amber-500",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-slate-200 bg-white/80 p-4 text-center dark:border-slate-700 dark:bg-slate-900/60"
                >
                  <s.icon className={cn("mx-auto mb-1 h-5 w-5", s.color)} />
                  <p className="text-xl font-bold text-slate-900 dark:text-white">
                    {s.value}
                  </p>
                  <p className="text-[11px] text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Filters */}
        <div className="panel mb-6 flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search labs by title…"
              className="input pl-9"
              aria-label="Search labs by title"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Difficulty
            </span>
            {difficultyOptions.map((option) => (
              <button
                key={option}
                onClick={() => setDifficulty(option)}
                className={cn("tab-pill", difficulty === option && "tab-pill-active")}
              >
                {option === "all" ? "All" : option}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["all", "All"],
                ["solved", "Solved only"],
                ["unsolved", "Unsolved only"],
              ] as Array<[StatusFilter, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                onClick={() => setStatusFilter(value)}
                className={cn("tab-pill", statusFilter === value && "tab-pill-active")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Domain filter */}
        <div className="panel mb-6 flex flex-wrap items-center gap-2 p-4">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Domain
          </span>
          {["all", ...CTF_DOMAINS].map((option) => (
            <button
              key={option}
              onClick={() => setDomain(option)}
              className={cn("tab-pill", domain === option && "tab-pill-active")}
            >
              {option === "all" ? "All domains" : option}
            </button>
          ))}
        </div>

        {/* Grid / empty state */}
        {filtered.length === 0 ? (
          <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              {published.length === 0 ? (
                <Flag className="h-7 w-7" />
              ) : (
                <Search className="h-7 w-7" />
              )}
            </span>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {published.length === 0 ? "No CTF labs yet" : "No labs match your filters"}
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {published.length === 0
                ? "Labs will appear here once they are published. Check back soon!"
                : "Try a different search, difficulty or solved-status filter."}
            </p>
            {published.length > 0 && (
              <button onClick={clearFilters} className="btn-outline mt-5">
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((challenge) => (
              <ChallengeCard
                key={challenge.id}
                challenge={challenge}
                solved={Boolean(solvedChallenges[challenge.id])}
                topicTitle={
                  challenge.linkedTopicId
                    ? nodeMap[challenge.linkedTopicId]?.title
                    : undefined
                }
                domain={domainOf(challenge)}
                onOpen={() => {
                  if (requireAuth("Sign in to play this lab and submit flags.")) {
                    setActiveId(challenge.id);
                  }
                }}
                onOpenTopic={() => {
                  if (challenge.linkedTopicId) openNode(challenge.linkedTopicId);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {activeChallenge && (
        <ChallengeDetail
          key={activeChallenge.id}
          challenge={activeChallenge}
          onClose={() => setActiveId(null)}
        />
      )}
    </>
  );
}

interface ChallengeCardProps {
  challenge: CtfChallenge;
  solved: boolean;
  domain: string;
  topicTitle?: string;
  onOpen: () => void;
  onOpenTopic: () => void;
}

function ChallengeCard({
  challenge,
  solved,
  domain,
  topicTitle,
  onOpen,
  onOpenTopic,
}: ChallengeCardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="panel card-hover group cursor-pointer p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className={cn("chip", difficultyStyles[challenge.difficulty])}>
            {challenge.difficulty}
          </span>
          <span className="chip bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
            {domain}
          </span>
        </span>
        <div className="flex items-center gap-2">
          {solved && (
            <span className="chip bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Check className="h-3 w-3" /> Solved
            </span>
          )}
          <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
            <Trophy className="h-3 w-3" /> {challenge.points}
          </span>
        </div>
      </div>

      <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
        {challenge.title}
      </h3>
      <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-slate-500 dark:text-slate-400">
        {challenge.scenario}
      </p>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        {topicTitle ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenTopic();
            }}
            className="min-w-0 truncate text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
            title={`Open topic: ${topicTitle}`}
          >
            {topicTitle}
          </button>
        ) : (
          <span className="text-xs text-slate-400">General lab</span>
        )}
        <span className="flex items-center gap-1 text-xs font-semibold text-slate-500 group-hover:text-sky-600 dark:text-slate-400 dark:group-hover:text-sky-400">
          Open lab <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </div>
  );
}

function ChallengeDetail({
  challenge,
  onClose,
}: {
  challenge: CtfChallenge;
  onClose: () => void;
}) {
  const { solvedChallenges, nodeMap, openNode, requireAuth, setAiPanelOpen } =
    useData();
  const { user } = useAuth();

  const [checkedTasks, setCheckedTasks] = useState<Set<string>>(
    () => new Set<string>()
  );
  const [revealedHints, setRevealedHints] = useState(0);
  const [flag, setFlag] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // The live subscription is the source of truth for solves — never write here.
  const solved = Boolean(solvedChallenges[challenge.id]);
  const topic = challenge.linkedTopicId
    ? nodeMap[challenge.linkedTopicId]
    : undefined;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const toggleTask = (id: string) => {
    setCheckedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submitFlag = async () => {
    if (!requireAuth("Sign in to submit flags and save your progress.")) return;
    const trimmed = flag.trim();
    if (!trimmed) {
      setFeedback({ kind: "error", text: "Enter a flag to submit." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await authedPost<FlagResponse>("/api/flag", {
        challengeId: challenge.id,
        flag: trimmed,
      });
      if (res.alreadySolved) {
        setFeedback({ kind: "info", text: "You've already solved this challenge." });
      } else if (res.correct) {
        setFeedback({
          kind: "success",
          text: `Correct flag! You earned ${res.points ?? challenge.points} points.`,
        });
      } else {
        setFeedback({ kind: "error", text: "Incorrect flag, try again." });
      }
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Something went wrong. Try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={challenge.title}
        className="panel my-auto flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <span className={cn("chip", difficultyStyles[challenge.difficulty])}>
                {challenge.difficulty}
              </span>
              <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                <Trophy className="h-3 w-3" /> {challenge.points} pts
              </span>
              {solved && (
                <span className="chip bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <Check className="h-3 w-3" /> Solved
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {challenge.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close challenge"
            className="btn-ghost h-8 w-8 shrink-0 p-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-6 overflow-y-auto px-6 py-6">
          {/* Scenario */}
          <section>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Terminal className="h-4 w-4 text-sky-500" /> Scenario brief
            </h3>
            <div className="prose-cyber rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
              <p className="!my-0">{challenge.scenario}</p>
            </div>
            {topic && (
              <button
                onClick={() => {
                  onClose();
                  openNode(topic.id);
                }}
                className="btn-ghost mt-2 px-0 text-sky-600 dark:text-sky-400"
              >
                Related topic: {topic.title}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </section>

          {/* Objectives */}
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Check className="h-4 w-4 text-sky-500" /> Objectives
              <span className="text-xs font-normal text-slate-400">
                {checkedTasks.size}/{challenge.tasks.length} complete
              </span>
            </h3>
            <div className="space-y-2">
              {challenge.tasks.map((task) => {
                const checked = checkedTasks.has(task.id);
                return (
                  <label
                    key={task.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors",
                      checked
                        ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-500/5"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    )}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
                      checked={checked}
                      onChange={() => toggleTask(task.id)}
                    />
                    <span
                      className={cn(
                        "text-slate-700 dark:text-slate-300",
                        checked && "text-slate-400 line-through dark:text-slate-500"
                      )}
                    >
                      {task.text}
                    </span>
                  </label>
                );
              })}
              {challenge.tasks.length === 0 && (
                <p className="text-sm text-slate-400">No objectives listed.</p>
              )}
            </div>
          </section>

          {/* Hints */}
          {challenge.hints.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Lightbulb className="h-4 w-4 text-amber-500" /> Hints
              </h3>
              <div className="space-y-2">
                {challenge.hints.slice(0, revealedHints).map((hint, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200"
                  >
                    <span className="font-semibold">Hint {i + 1}:</span> {hint}
                  </div>
                ))}
                {revealedHints < challenge.hints.length ? (
                  <button
                    onClick={() => setRevealedHints((n) => n + 1)}
                    className="btn-outline text-amber-700 dark:text-amber-300"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Reveal hint {revealedHints + 1} of {challenge.hints.length}
                  </button>
                ) : (
                  <p className="text-xs text-slate-400">All hints revealed.</p>
                )}
              </div>
            </section>
          )}

          {/* Flag submission */}
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Flag className="h-4 w-4 text-sky-500" /> Submit your flag
            </h3>

            {solved ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  <Check className="h-4 w-4" /> Challenge solved
                </p>
                <p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-200/80">
                  You earned {solvedChallenges[challenge.id]?.points ?? challenge.points}{" "}
                  points. Nice work!
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Terminal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={flag}
                      onChange={(e) => setFlag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") submitFlag();
                      }}
                      placeholder="flag{...}"
                      aria-label="Flag"
                      className="input pl-9 font-mono"
                    />
                  </div>
                  <button
                    onClick={submitFlag}
                    disabled={submitting}
                    className="btn-primary shrink-0"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Flag className="h-4 w-4" />
                    )}
                    Submit flag
                  </button>
                </div>
                {!user && (
                  <p className="mt-2 text-[11px] text-slate-400">
                    Sign in to submit flags and save your progress.
                  </p>
                )}
                {feedback && (
                  <p
                    className={cn(
                      "mt-3 flex items-center gap-1.5 text-sm",
                      feedback.kind === "error"
                        ? "text-red-600 dark:text-red-400"
                        : feedback.kind === "success"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                    )}
                  >
                    {feedback.kind === "error" ? (
                      <AlertCircle className="h-4 w-4" />
                    ) : feedback.kind === "success" ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Flag className="h-4 w-4" />
                    )}
                    {feedback.text}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <button
            onClick={() => setAiPanelOpen(true)}
            className="btn-amber"
          >
            <Sparkles className="h-4 w-4" /> Ask AI about this topic
          </button>
          <button onClick={onClose} className="btn-outline">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
