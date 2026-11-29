"use client";

import { useRouter } from "next/navigation";
import { ArrowUpRight, FileText, Flag, LayoutDashboard, Map, Terminal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";

interface Item {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon: typeof Map;
  action: () => void;
}

function fuzzyScore(text: string, query: string): number {
  const t = text.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return 1;
  if (t.includes(q)) return 100 - t.indexOf(q);
  let score = 0;
  let qi = 0;
  for (const char of t) {
    if (char === q[qi]) {
      score += 2;
      qi++;
      if (qi === q.length) break;
    }
  }
  return qi === q.length ? score : -1;
}

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen, nodes, cheatsheets, challenges, openNode } = useData();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (paletteOpen) {
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [paletteOpen]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => {
      setPaletteOpen(false);
      router.push(href);
    };
    return [
      ...nodes.map((n) => ({
        id: `node-${n.id}`,
        label: n.title,
        group: "Roadmap Topics",
        hint: n.summary,
        icon: Map,
        action: () => {
          setPaletteOpen(false);
          openNode(n.id);
          if (window.location.pathname !== "/") router.push("/");
        },
      })),
      ...cheatsheets.map((c) => ({
        id: `cheat-${c.id}`,
        label: c.title,
        group: "Cheatsheets",
        hint: c.description,
        icon: Terminal,
        action: () => go(`/cheatsheets?sheet=${c.slug}`),
      })),
      ...challenges.filter((c) => c.published).map((c) => ({
        id: `ctf-${c.id}`,
        label: c.title,
        group: "CTF Challenges",
        hint: `${c.difficulty} · ${c.points} pts`,
        icon: Flag,
        action: () => go(`/challenges?challenge=${c.id}`),
      })),
      { id: "page-dashboard", label: "Dashboard & Progress", group: "Pages", hint: "Streaks, badges, activity", icon: LayoutDashboard, action: () => go("/dashboard") },
      { id: "page-ctf", label: "All Challenges", group: "Pages", hint: "CTF labs", icon: Flag, action: () => go("/challenges") },
      { id: "page-cheats", label: "All Cheatsheets", group: "Pages", hint: "Command reference", icon: FileText, action: () => go("/cheatsheets") },
    ];
  }, [nodes, cheatsheets, challenges, openNode, router, setPaletteOpen]);

  const results = useMemo(() => {
    return items
      .map((item) => ({ item, score: fuzzyScore(`${item.label} ${item.hint ?? ""}`, query) }))
      .filter((r) => r.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((r) => r.item);
  }, [items, query]);

  useEffect(() => setActive(0), [query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      results[active].action();
    }
  };

  return (
    <Modal open={paletteOpen} onClose={() => setPaletteOpen(false)} className="max-w-2xl" align="top">
      <div className="border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 px-4">
          <span className="text-slate-400">⌕</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search topics, commands, challenges..."
            className="h-14 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <kbd className="rounded border border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-400 dark:border-slate-600">ESC</kbd>
        </div>
      </div>
      <div className="max-h-[55vh] overflow-y-auto p-2">
        {results.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-400">No matches found.</p>
        )}
        {results.map((item, i) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onMouseEnter={() => setActive(i)}
              onClick={item.action}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                i === active ? "bg-sky-50 dark:bg-sky-500/10" : "hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${i === active ? "bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800"}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">{item.label}</span>
                <span className="block truncate text-xs text-slate-400">{item.group}{item.hint ? ` · ${item.hint}` : ""}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300" />
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-4 border-t border-slate-200 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">
        <span>↑↓ navigate</span>
        <span>↵ open</span>
      </div>
    </Modal>
  );
}
