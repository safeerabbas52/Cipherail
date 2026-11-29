"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  Send,
  Sparkles,
  ChevronDown,
  Command,
  Github,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react";
import { collection, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { uid, cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/", label: "Roadmap" },
  { href: "/projects", label: "Projects" },
  { href: "/challenges", label: "Challenges" },
  { href: "/cheatsheets", label: "Cheatsheets" },
  { href: "/leaderboard", label: "Leaderboard" },
];

function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      await addDoc(collection(db, "feedback"), {
        id: uid("fb"),
        message,
        email,
        createdAt: new Date().toISOString(),
        status: "open",
      });
      setSent(true);
      setTimeout(() => {
        setSent(false);
        setOpen(false);
        setMessage("");
      }, 2500);
    } catch (err) {
      console.error(err);
      alert("Could not send feedback.");
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-sky-500 dark:text-slate-400"
      >
        <MessageSquare className="h-3.5 w-3.5" /> Feedback
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="panel w-full max-w-md p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Send Feedback
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Help us improve CIPHERAIL. What can we do better?
            </p>
            {sent ? (
              <p className="my-6 text-center text-sm font-semibold text-emerald-500">
                Thank you! Feedback received.
              </p>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <textarea
                  rows={4}
                  className="input"
                  placeholder="Your comments, feature requests or bug reports..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
                <input
                  type="email"
                  className="input"
                  placeholder="Email (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="btn-outline h-9 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary h-9 text-xs">
                    <Send className="h-3.5 w-3.5" /> Submit
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function BrandMark() {
  return (
    <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0a1322] shadow-[0_10px_26px_-12px_rgba(56,189,248,0.75)]">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
        <path
          d="M17 5.5H9.5L5.5 9.5v5l4 4H17"
          stroke="url(#brandGrad)"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        <path
          d="M12.5 12h3.2"
          stroke="#f0c14b"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        <defs>
          <linearGradient
            id="brandGrad"
            x1="5"
            y1="5"
            x2="18"
            y2="19"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#8fe9ff" />
            <stop offset="1" stopColor="#2ea6d8" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const { user, profile, isAdmin, signOut } = useAuth();
  const {
    setPaletteOpen,
    aiPanelOpen,
    setAiPanelOpen,
    setAuthModalOpen,
    requireAuth,
  } = useData();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const firstName =
    profile?.displayName?.split(" ")[0] ?? user?.email?.split("@")[0] ?? null;
  const navLinks = links.map((link) =>
    link.href === "/dashboard" && firstName
      ? { ...link, label: `Dashboard · ${firstName}` }
      : link
  );

  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/55 backdrop-blur-2xl dark:border-white/[0.06] dark:bg-[#070d18]/70">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <BrandMark />
          <span className="hidden text-[15px] font-extrabold uppercase tracking-[0.16em] text-slate-900 dark:text-white sm:block">
            CIPHER<span className="text-sky-400">AIL</span>
          </span>
        </Link>

        <nav className="hidden min-w-0 items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "tab-pill !px-3 !py-1.5 !text-[12px]",
                pathname === link.href && "tab-pill-active"
              )}
            >
              {link.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className={cn(
                "tab-pill tab-pill-cyan !px-3 !py-1.5 !text-[12px]",
                pathname === "/admin" && "tab-pill-cyan"
              )}
            >
              Admin
            </Link>
          )}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setPaletteOpen(true)}
            className="glass hidden h-9 items-center gap-2 rounded-full px-3.5 text-[13px] text-slate-500 transition-colors hover:border-sky-300/50 dark:text-slate-400 lg:flex"
          >
            <Search className="h-4 w-4" />
            <span>Search anything...</span>
            <kbd className="ml-2 flex items-center gap-0.5 rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-600">
              <Command className="h-3 w-3" />K
            </kbd>
          </button>
          <button
            aria-label="Search"
            onClick={() => setPaletteOpen(true)}
            className="btn-ghost h-9 w-9 p-0 lg:hidden"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            aria-label="Toggle AI tutor"
            title="Rail AI"
            onClick={() => {
              if (
                !aiPanelOpen &&
                !requireAuth("Sign in to use the AI tutor.")
              )
                return;
              setAiPanelOpen(!aiPanelOpen);
            }}
            className={cn(
              "btn-ghost h-9 w-9 p-0",
              aiPanelOpen &&
                "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300"
            )}
          >
            <Sparkles className="h-[18px] w-[18px]" />
          </button>
          <button
            aria-label="Toggle theme"
            onClick={toggle}
            className="btn-ghost h-9 w-9 p-0"
          >
            {theme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </button>

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 py-1 pl-1 pr-2 dark:border-slate-700"
              >
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt="" className="h-7 w-7 rounded-full" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                    {(profile?.displayName ?? user.email ?? "U")[0].toUpperCase()}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
              {profileOpen && (
                <div className="glass absolute right-0 top-11 w-60 rounded-2xl p-1.5 shadow-2xl animate-fade-in">
                  <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {profile?.displayName}
                    </p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                        <Trophy className="h-3 w-3" /> {profile?.rank}
                      </span>
                      <span className="chip bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                        🔥 {profile?.streak ?? 0} day streak
                      </span>
                    </div>
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <UserIcon className="h-4 w-4" /> My Dashboard
                  </Link>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      signOut();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="btn-primary h-9 shrink-0 whitespace-nowrap"
            >
              Sign in
            </button>
          )}

          <button
            aria-label="Menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="btn-ghost h-9 w-9 p-0 md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="flex flex-wrap gap-1.5 border-t border-white/10 px-4 py-3 backdrop-blur-2xl md:hidden">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "tab-pill !py-1.5",
                pathname === link.href && "tab-pill-active"
              )}
            >
              {link.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" className="tab-pill tab-pill-cyan !py-1.5">
              Admin Center
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/70 py-8 dark:border-white/[0.06]">
      <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 px-6 text-xs text-slate-500 sm:flex-row">
        <p>
          <FeedbackButton /> © {new Date().getFullYear()} CIPHERAIL. Built for
          ethical learning and authorized labs only.
        </p>
        <div className="flex items-center gap-4">
          <a
            href="https://owasp.org/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <Github className="h-3.5 w-3.5" /> OWASP
          </a>
          <Link
            href="/cheatsheets"
            className="hover:text-slate-800 dark:hover:text-slate-200"
          >
            Cheatsheets
          </Link>
        </div>
      </div>
    </footer>
  );
}
