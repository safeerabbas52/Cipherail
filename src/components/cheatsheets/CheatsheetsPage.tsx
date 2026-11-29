"use client";

import {
  ArrowUpRight,
  BookOpen,
  Bug,
  Check,
  Cloud,
  Copy,
  Crosshair,
  FileCode2,
  Fingerprint,
  Globe,
  KeyRound,
  Lock,
  Network,
  Radio,
  ScanSearch,
  Search,
  SearchX,
  Server,
  Shield,
  Terminal,
  X,
  type LucideIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useData } from "@/components/providers/DataProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { AuthGate } from "@/components/layout/AuthGate";
import type { CheatCommand, Cheatsheet } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Icon names come from Firestore as strings — map them defensively. */
const ICON_MAP: Record<string, LucideIcon> = {
  scansearch: ScanSearch,
  arrowupright: ArrowUpRight,
  globe: Globe,
  radio: Radio,
  terminal: Terminal,
  powershell: Terminal,
  shield: Shield,
  shieldcheck: Shield,
  network: Network,
  cloud: Cloud,
  bug: Bug,
  keyround: KeyRound,
  fingerprint: Fingerprint,
  crosshair: Crosshair,
  server: Server,
  lock: Lock,
  bookopen: BookOpen,
  filecode2: FileCode2,
  search: Search,
};

function iconFor(name: string): LucideIcon {
  return ICON_MAP[name.trim().toLowerCase()] ?? FileCode2;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    []
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setCopied(false);
        timer.current = null;
      }, 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied to clipboard" : `Copy command: ${value}`}
      className={cn(
        "btn-outline shrink-0 px-2.5 py-1.5 text-xs",
        copied && "border-emerald-300 text-emerald-600 dark:border-emerald-500/40 dark:text-emerald-400"
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function CommandRow({
  command,
  parentTitle,
}: {
  command: CheatCommand;
  parentTitle?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 transition-colors hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-sky-500/40">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {parentTitle && (
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
              {parentTitle}
            </p>
          )}
          <code className="block whitespace-pre-wrap break-all font-mono text-[13px] font-semibold leading-5 text-slate-800 dark:text-slate-100">
            {command.command}
          </code>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {command.description}
          </p>
          {command.example && (
            <p className="mt-2 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] leading-5 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <span className="mr-1.5 font-sans font-semibold text-slate-400 dark:text-slate-500">e.g.</span>
              {command.example}
            </p>
          )}
        </div>
        <CopyButton value={command.command} />
      </div>
    </div>
  );
}

function SheetButton({
  sheet,
  active,
  mobile = false,
  onSelect,
}: {
  sheet: Cheatsheet;
  active: boolean;
  mobile?: boolean;
  onSelect: (slug: string) => void;
}) {
  const Icon = iconFor(sheet.icon);
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(sheet.slug)}
      className={cn(
        "rounded-lg text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
        mobile
          ? cn(
              "flex w-40 shrink-0 flex-col gap-2 border p-3",
              active
                ? "border-sky-400 bg-sky-50 dark:border-sky-500/60 dark:bg-sky-500/10"
                : "border-slate-200 bg-white hover:border-sky-300 dark:border-slate-700 dark:bg-[#111827] dark:hover:border-sky-500/40"
            )
          : cn(
              "flex w-full items-center gap-3 p-2.5",
              active
                ? "bg-sky-50 text-sky-900 dark:bg-sky-500/10 dark:text-sky-100"
                : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            )
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          active
            ? "bg-sky-600 text-white dark:bg-sky-500"
            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{sheet.title}</span>
        <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
          {sheet.category} · {sheet.commands.length} commands
        </span>
      </span>
    </button>
  );
}

function EmptyState({
  icon: Icon,
  title,
  message,
  children,
}: {
  icon: LucideIcon;
  title: string;
  message: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{message}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

interface ResultGroup {
  sheet: Cheatsheet;
  commands: CheatCommand[];
}

export function CheatsheetsPage() {
  const { cheatsheets } = useData();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const sheetParam = searchParams.get("sheet");

  const [query, setQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);
  const handledParam = useRef<string | null>(null);

  const sheets = useMemo(
    () => [...cheatsheets].sort((a, b) => a.order - b.order),
    [cheatsheets]
  );
  const totalCommands = sheets.reduce((sum, sheet) => sum + sheet.commands.length, 0);

  // Deep links such as /cheatsheets?sheet=nmap select (and scroll to) that sheet.
  useEffect(() => {
    if (!sheetParam || handledParam.current === sheetParam) return;
    const target = sheets.find((sheet) => sheet.slug === sheetParam);
    if (!target) return; // data may still be loading
    handledParam.current = sheetParam;
    setSelectedSlug(target.slug);
    setQuery("");
    detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [sheetParam, sheets]);

  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;
  const searchTerm = trimmed.toLowerCase();

  const results = useMemo<ResultGroup[]>(() => {
    if (!searchTerm) return [];
    return sheets
      .map((sheet) => {
        const titleMatches = sheet.title.toLowerCase().includes(searchTerm);
        const commands = titleMatches
          ? sheet.commands
          : sheet.commands.filter(
              (command) =>
                command.command.toLowerCase().includes(searchTerm) ||
                command.description.toLowerCase().includes(searchTerm)
            );
        return { sheet, commands };
      })
      .filter((group) => group.commands.length > 0);
  }, [sheets, searchTerm]);

  const resultCount = results.reduce((sum, group) => sum + group.commands.length, 0);
  const selectedSheet = sheets.find((sheet) => sheet.slug === selectedSlug) ?? sheets[0] ?? null;

  function selectSheet(slug: string) {
    setSelectedSlug(slug);
    setQuery(""); // show the chosen sheet in full, not a previous search
  }

  if (!user) {
    return (
      <AuthGate
        title="Sign in to open the cheatsheets"
        description="Command, payload and filter cheatsheets are available to signed-in members. Create a free account to browse the full library."
        reason="Sign in or create an account to view the cheatsheets."
      />
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      {/* Hero */}
      <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-sky-50 to-amber-50 p-6 dark:border-slate-800 dark:from-[#111827] dark:via-[#111827] dark:to-[#1a2233] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="chip mb-3 bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
              <Terminal className="mr-1 h-3 w-3" /> Quick reference
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Command &amp; Payload{" "}
              <span className="bg-gradient-to-r from-sky-500 to-amber-500 bg-clip-text text-transparent">
                Cheatsheets
              </span>
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
              A curated library of commands, filters and payloads for every phase of an engagement.
              Sign in to browse the full library of commands, filters and payloads.
            </p>
          </div>
          <div className="grid w-full shrink-0 grid-cols-2 gap-3 lg:w-auto">
            {[
              { label: "Cheatsheets", value: sheets.length, icon: BookOpen, color: "text-sky-500" },
              { label: "Commands", value: totalCommands, icon: Terminal, color: "text-amber-500" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white/80 p-4 text-center dark:border-slate-700 dark:bg-slate-900/60"
              >
                <stat.icon className={cn("mx-auto mb-1 h-5 w-5", stat.color)} />
                <p className="text-xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                <p className="text-[11px] text-slate-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search commands, payloads or cheatsheet titles…"
          aria-label="Search cheatsheets and commands"
          className="input pl-9 pr-10"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="btn-ghost absolute right-1.5 top-1/2 h-8 w-8 -translate-y-1/2 p-0"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Category list: sidebar on desktop, horizontal scroller on mobile */}
        <aside>
          <p className="label hidden lg:block">Categories</p>
          <nav
            aria-label="Cheatsheet categories"
            className="panel hidden gap-1 p-2 lg:flex lg:flex-col"
          >
            {sheets.map((sheet) => (
              <SheetButton
                key={sheet.slug}
                sheet={sheet}
                active={!isSearching && sheet.slug === selectedSheet?.slug}
                onSelect={selectSheet}
              />
            ))}
          </nav>
          {sheets.length > 0 && (
            <nav
              aria-label="Cheatsheet categories"
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:hidden"
            >
              {sheets.map((sheet) => (
                <SheetButton
                  key={sheet.slug}
                  sheet={sheet}
                  mobile
                  active={!isSearching && sheet.slug === selectedSheet?.slug}
                  onSelect={selectSheet}
                />
              ))}
            </nav>
          )}
        </aside>

        {/* Detail */}
        <section ref={detailRef} className="panel min-h-[24rem] p-4 sm:p-6">
          {sheets.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No cheatsheets available yet"
              message="Command references will appear here as soon as they are published."
            />
          ) : isSearching ? (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Search results</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {resultCount} {resultCount === 1 ? "command" : "commands"} matching “{trimmed}”
                  </p>
                </div>
                <button type="button" onClick={() => setQuery("")} className="btn-ghost text-xs">
                  <X className="h-3.5 w-3.5" /> Clear search
                </button>
              </div>

              {results.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="No matching commands"
                  message="Nothing matched your search. Try a tool name, a flag or a shorter keyword."
                />
              ) : (
                results.map((group) => {
                  const Icon = iconFor(group.sheet.icon);
                  return (
                    <div key={group.sheet.slug} className="mb-6 last:mb-0">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                          <Icon className="h-4 w-4" />
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {group.sheet.title}
                        </h3>
                        <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {group.sheet.category}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {group.commands.map((command) => (
                          <CommandRow key={command.id} command={command} parentTitle={group.sheet.title} />
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </>
          ) : (
            selectedSheet && (
              <>
                <header className="mb-5 flex items-start gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                    {(() => {
                      const Icon = iconFor(selectedSheet.icon);
                      return <Icon className="h-5 w-5" />;
                    })()}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        {selectedSheet.title}
                      </h2>
                      <span className="chip bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                        {selectedSheet.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                      {selectedSheet.description}
                    </p>
                  </div>
                </header>

                <div className="space-y-2">
                  {selectedSheet.commands.map((command) => (
                    <CommandRow key={command.id} command={command} />
                  ))}
                </div>
              </>
            )
          )}
        </section>
      </div>
    </div>
  );
}
