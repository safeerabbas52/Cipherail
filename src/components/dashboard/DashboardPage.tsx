"use client";

import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Check,
  Crown,
  ExternalLink,
  Flag,
  Flame,
  Lock,
  LogIn,
  Network,
  Radio,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { BADGES, RANKS, type ActivityDay, type Briefing } from "@/lib/types";
import { cn, formatDate, lastNDays } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Helpers & constants                                                          */
/* -------------------------------------------------------------------------- */

/** Map a day's points to a 0–4 intensity level for the heatmap. */
function pointsLevel(points: number): number {
  if (points <= 0) return 0;
  if (points < 10) return 1;
  if (points < 30) return 2;
  if (points < 60) return 3;
  return 4;
}

const HEAT_CELL: Record<number, string> = {
  0: "bg-slate-200 dark:bg-slate-800",
  1: "bg-emerald-200 dark:bg-emerald-900",
  2: "bg-emerald-300 dark:bg-emerald-700",
  3: "bg-emerald-400 dark:bg-emerald-600",
  4: "bg-emerald-500 dark:bg-emerald-500",
};

const SEVERITY_CHIP: Record<Briefing["severity"], string> = {
  Critical: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  High: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  Medium: "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  Low: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
};

const BADGE_ICONS: Record<string, LucideIcon> = {
  "network-ninja": Network,
  "owasp-defender": ShieldCheck,
  "flag-hunter": Flag,
  "streak-7": Flame,
  "quiz-master": Brain,
};

/** Human-readable, auto-derivation hints shown on locked badges. */
const BADGE_HINTS: Record<string, string> = {
  "network-ninja": "Auto-unlocks after completing 5 networking topics.",
  "owasp-defender": "Auto-unlocks by finishing the OWASP Top 10 track.",
  "flag-hunter": "Auto-unlocks by solving your first CTF challenge.",
  "streak-7": "Auto-unlocks after keeping a 7-day study streak.",
  "quiz-master": "Auto-unlocks after passing 10 AI knowledge checks.",
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone: string;
}

function StatCard({ label, value, icon: Icon, tone }: StatCardProps) {
  return (
    <div className="panel card-hover flex items-center gap-3 p-4">
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
          tone
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xl font-bold text-slate-900 dark:text-white">
          {value}
        </p>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dashboard                                                                   */
/* -------------------------------------------------------------------------- */

export function DashboardPage() {
  const {
    activity,
    progress,
    nodes,
    challenges,
    solvedChallenges,
    briefings,
    openNode,
    requireAuth,
    setOnboardingOpen,
  } = useData();
  const { user, profile } = useAuth();

  /* ----- Derived stats --------------------------------------------------- */
  const totalPoints = profile?.totalPoints ?? 0;
  const currentStreak = profile?.streak ?? 0;
  const longestStreak = profile?.longestStreak ?? 0;
  const topicsDone = Object.values(progress).filter((s) => s === "done").length;
  const challengesSolved = Object.keys(solvedChallenges).length;
  const quizzesTaken = activity.reduce((sum, day) => sum + day.quizzesTaken, 0);
  const totalTopics = nodes.length;
  const knowledgePercent = totalTopics
    ? Math.round((topicsDone / totalTopics) * 100)
    : 0;

  /* ----- Rank progress (computed from RANKS) ----------------------------- */
  const rankIndex = RANKS.reduce(
    (acc, rank, idx) => (totalPoints >= rank.minPoints ? idx : acc),
    0
  );
  const currentRank = RANKS[rankIndex];
  const nextRank = RANKS[rankIndex + 1] ?? null;
  const rankSpan = nextRank ? nextRank.minPoints - currentRank.minPoints : 0;
  const rankPercent = nextRank
    ? Math.max(
        0,
        Math.min(
          100,
          ((totalPoints - currentRank.minPoints) / rankSpan) * 100
        )
      )
    : 100;

  /* ----- Stats array ----------------------------------------------------- */
  const stats: StatCardProps[] = [
    {
      label: "Total points",
      value: totalPoints,
      icon: Trophy,
      tone: "bg-amber-100 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300",
    },
    {
      label: "Current streak",
      value: `${currentStreak}d`,
      icon: Flame,
      tone: "bg-orange-100 text-orange-600 dark:bg-orange-400/10 dark:text-orange-300",
    },
    {
      label: "Longest streak",
      value: `${longestStreak}d`,
      icon: Award,
      tone: "bg-rose-100 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300",
    },
    {
      label: "Current rank",
      value: profile?.rank ?? RANKS[0].name,
      icon: Crown,
      tone: "bg-violet-100 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300",
    },
    {
      label: "Topics done",
      value: topicsDone,
      icon: BookOpen,
      tone: "bg-sky-100 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
    },
    {
      label: "CTFs solved",
      value: challengesSolved,
      icon: Flag,
      tone: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
    },
    {
      label: "Quizzes taken",
      value: quizzesTaken,
      icon: Brain,
      tone: "bg-indigo-100 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-300",
    },
    {
      label: "Knowledge coverage",
      value: `${knowledgePercent}%`,
      icon: Brain,
      tone: "bg-cyan-100 text-cyan-600 dark:bg-cyan-400/10 dark:text-cyan-300",
    },
  ];

  /* ----- Activity heatmap (last 12 weeks) -------------------------------- */
  const heatCells = useMemo(() => {
    const days = lastNDays(84);
    const byDate = new Map(activity.map((day) => [day.id, day]));
    const first = days[0];
    // Sunday-based rows; pad the first column so days line up by weekday.
    const leading = first ? new Date(`${first}T00:00:00Z`).getUTCDay() : 0;
    const cells: Array<{ key: string; date: string | null; day?: ActivityDay }> = [];

    for (let i = 0; i < leading; i += 1) {
      cells.push({ key: `lead-${i}`, date: null });
    }
    for (const date of days) {
      const day = byDate.get(date);
      cells.push({ key: date, date, ...(day ? { day } : {}) });
    }
    return cells;
  }, [activity]);

  const activeDays = activity.filter((day) => day.points > 0).length;

  /* ----- Briefings, in-progress topics and badge state ------------------- */
  const sortedBriefings = useMemo(
    () => [...briefings].sort((a, b) => b.date.localeCompare(a.date)),
    [briefings]
  );
  const nodeMap = useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodes]
  );
  const inProgress = useMemo(
    () => nodes.filter((node) => progress[node.id] === "in-progress"),
    [nodes, progress]
  );
  const earnedBadgeIds = useMemo(
    () => new Set(profile?.badges ?? []),
    [profile?.badges]
  );
  const displayName =
    profile?.displayName?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split("@")[0] ||
    null;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-8 sm:px-6">
      {/* Header ----------------------------------------------------------- */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {displayName ? `${displayName}'s Dashboard` : "Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your progress, streaks and achievements at a glance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user && profile && !profile.onboarding?.completed && (
            <button
              onClick={() => setOnboardingOpen(true)}
              className="btn-outline"
            >
              <Sparkles className="h-4 w-4" /> Personalize path
            </button>
          )}
          {profile && (
            <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
              <Crown className="h-3 w-3" /> {profile.rank ?? currentRank.name}
            </span>
          )}
        </div>
      </div>

      {/* Guest prompt ----------------------------------------------------- */}
      {!user && (
        <div className="panel flex flex-col items-start gap-3 border-sky-200 bg-sky-50/60 p-4 dark:border-sky-500/20 dark:bg-sky-500/5 sm:flex-row sm:items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
            <LogIn className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Your journey starts here
            </p>
            <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Sign in to save progress, build streaks and unlock ranks and
              badges. Everything below is a preview of what&apos;s waiting for
              you.
            </p>
          </div>
          <button
            onClick={() =>
              requireAuth("Sign in to start tracking your cybersecurity journey.")
            }
            className="btn-primary shrink-0"
          >
            <LogIn className="h-4 w-4" /> Sign in to get started
          </button>
        </div>
      )}

      {/* Stat cards ------------------------------------------------------- */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {/* Main content grid ------------------------------------------------ */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Activity heatmap */}
        <section className="panel p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Activity className="h-4 w-4 text-emerald-500" /> Activity
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Last 12 weeks · {activeDays} active {activeDays === 1 ? "day" : "days"}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={cn("h-3 w-3 rounded-sm", HEAT_CELL[level])}
                />
              ))}
              <span>More</span>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto pb-1">
            <div
              className="grid grid-flow-col gap-1"
              style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))" }}
            >
              {heatCells.map((cell) => {
                if (cell.date === null) {
                  return (
                    <div key={cell.key} className="h-3.5 w-3.5" aria-hidden="true" />
                  );
                }
                const day = cell.day;
                const points = day?.points ?? 0;
                const label = `${formatDate(cell.date)} — ${points} pts · ${
                  day?.topicsDone ?? 0
                } topics · ${day?.quizzesTaken ?? 0} quizzes · ${
                  day?.challengesSolved ?? 0
                } challenges`;
                return (
                  <div
                    key={cell.key}
                    title={label}
                    className={cn(
                      "h-3.5 w-3.5 rounded-sm",
                      HEAT_CELL[pointsLevel(points)]
                    )}
                  />
                );
              })}
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Each square is a day; brighter greens mean more points earned.
            Hover a square for details.
          </p>
        </section>

        {/* Daily cyber briefing / CVEs */}
        <section className="panel p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Radio className="h-4 w-4 text-red-500" /> Daily Cyber Briefing
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Latest threats and CVEs mapped to your roadmap.
          </p>

          {sortedBriefings.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-700">
              <Radio className="mx-auto h-6 w-6 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                No briefings yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Check back soon for fresh threat intel.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {sortedBriefings.map((briefing) => {
                const linkedId = briefing.linkedTopicId;
                const linkedTitle = linkedId
                  ? nodeMap.get(linkedId)?.title ?? "Related topic"
                  : null;
                return (
                  <li key={briefing.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn("chip", SEVERITY_CHIP[briefing.severity])}
                      >
                        {briefing.severity}
                      </span>
                      {briefing.cve && (
                        <span className="chip bg-slate-100 font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {briefing.cve}
                        </span>
                      )}
                      <time className="ml-auto text-[11px] text-slate-400">
                        {formatDate(briefing.date)}
                      </time>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                      {briefing.title}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      {briefing.summary}
                    </p>
                    {(linkedId || briefing.url) && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {linkedId && (
                          <button
                            onClick={() => openNode(linkedId)}
                            className="btn-ghost px-2 py-1 text-xs text-sky-600 dark:text-sky-300"
                          >
                            <BookOpen className="h-3.5 w-3.5" /> {linkedTitle}
                          </button>
                        )}
                        {briefing.url && (
                          <a
                            href={briefing.url}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-ghost px-2 py-1 text-xs"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Read more
                          </a>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Rank progress */}
        <section className="panel p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Target className="h-4 w-4 text-violet-500" /> Rank progress
          </h2>
          <div className="mt-4 flex items-center gap-2 text-sm">
            <span className="font-semibold text-slate-900 dark:text-white">
              {currentRank.name}
            </span>
            {nextRank && (
              <>
                <ArrowRight className="h-4 w-4 text-slate-400" />
                <span className="text-slate-500 dark:text-slate-400">
                  {nextRank.name}
                </span>
              </>
            )}
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500 transition-all"
              style={{ width: `${rankPercent}%` }}
            />
          </div>
          <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            {nextRank
              ? `${totalPoints} / ${nextRank.minPoints} pts to ${nextRank.name}`
              : `Top rank reached — ${currentRank.name}`}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Earn points from topics, quizzes and CTF challenges to rank up
            automatically.
          </p>
        </section>

        {/* In-progress topics */}
        <section className="panel p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <BookOpen className="h-4 w-4 text-sky-500" /> In progress
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Pick up where you left off.
          </p>

          {inProgress.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-700">
              <BookOpen className="mx-auto h-6 w-6 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                Nothing in progress yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Open a roadmap topic and mark it in progress to see it here.
              </p>
            </div>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {inProgress.slice(0, 6).map((node) => (
                <li key={node.id}>
                  <button
                    onClick={() => openNode(node.id)}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-200">
                      {node.title}
                    </span>
                    {node.tier === "core" && (
                      <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                        Core
                      </span>
                    )}
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  </button>
                </li>
              ))}
              {inProgress.length > 6 && (
                <li className="px-2 pt-1 text-[11px] text-slate-400">
                  + {inProgress.length - 6} more in progress
                </li>
              )}
            </ul>
          )}
        </section>

        {/* Rank ladder preview */}
        <section className="panel p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Crown className="h-4 w-4 text-amber-500" /> Rank ladder
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Every rank unlocks as you earn points.
          </p>
          <div className="mt-3 space-y-1">
            {RANKS.map((rank, index) => {
              const isCurrent = index === rankIndex;
              return (
                <div
                  key={rank.name}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2",
                    isCurrent && "bg-sky-50 dark:bg-sky-500/10"
                  )}
                >
                  <span
                    className={cn(
                      "text-sm font-medium",
                      isCurrent
                        ? "text-sky-700 dark:text-sky-300"
                        : "text-slate-600 dark:text-slate-300"
                    )}
                  >
                    {rank.name}
                  </span>
                  <span className="text-xs text-slate-400">
                    {rank.minPoints === 0 ? "Start" : `${rank.minPoints} pts`}
                    {isCurrent && user && (
                      <span className="ml-2 font-semibold text-sky-600 dark:text-sky-300">
                        You
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Badges */}
        <section className="panel p-5 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-amber-500" /> Badges
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Achievements unlock automatically as you learn — no claiming
                needed.
              </p>
            </div>
            <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {earnedBadgeIds.size} / {BADGES.length} earned
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {BADGES.map((badge) => {
              const earned = earnedBadgeIds.has(badge.id);
              const Icon = BADGE_ICONS[badge.id] ?? Award;
              return (
                <div
                  key={badge.id}
                  className={cn(
                    "rounded-lg border p-3",
                    earned
                      ? "border-amber-200 bg-amber-50/60 dark:border-amber-400/20 dark:bg-amber-400/5"
                      : "border-slate-200 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        earned
                          ? "bg-amber-100 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300"
                          : "bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-sm font-semibold",
                        earned
                          ? "text-slate-900 dark:text-white"
                          : "text-slate-500 dark:text-slate-400"
                      )}
                    >
                      {badge.name}
                    </span>
                    {earned ? (
                      <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    {badge.description}
                  </p>
                  <p className="mt-1 text-[11px] italic leading-4 text-slate-400">
                    {earned
                      ? "Unlocked — nicely done!"
                      : BADGE_HINTS[badge.id] ?? "Keep learning to unlock."}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Tip: solve a CTF to earn Flag Hunter, hit a 7-day streak for Week
            Warrior, and pass 10 AI quizzes for Quiz Master.
          </p>
        </section>
      </div>

      {/* Footer note ------------------------------------------------------ */}
      <p className="text-center text-[11px] text-slate-400">
        Tracking {challenges.filter((c) => c.published).length} published CTF
        labs and {nodes.length} roadmap topics.
      </p>
    </div>
  );
}
