"use client";

import {
  Bot,
  Check,
  Copy,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { authedPost } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "model";
  text: string;
}

function CodePre({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const text = ref.current?.textContent ?? "";
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="group relative my-3">
      <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded bg-slate-700/80 px-1.5 py-1 text-[10px] text-slate-200 opacity-0 transition-opacity group-hover:opacity-100">
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        <button onClick={copy} type="button">{copied ? "Copied" : "Copy"}</button>
      </div>
      <pre ref={ref} className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] leading-5 text-slate-100 dark:bg-black/50">
        {children}
      </pre>
    </div>
  );
}

export function AITutorPanel() {
  const { aiPanelOpen, setAiPanelOpen, aiContextTopic, aiConfig } = useData();
  const { user } = useAuth();
  const { requireAuth } = useData();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      text: "Hi! I'm **Rail AI**, your cybersecurity tutor. Ask me anything about cybersecurity, ethical hacking, networking, defense, or certifications. I stay strictly within security topics.\n\nTry a suggested prompt below to get started.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (aiPanelOpen && aiContextTopic) {
      setInput(`Explain ${aiContextTopic} and why it matters in cybersecurity.`);
    }
  }, [aiPanelOpen, aiContextTopic]);

  const send = useCallback(async (text?: string) => {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    if (!requireAuth("Sign in to chat with Rail AI.")) return;

    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, { role: "user", text: message }]);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const res = await authedPost<{ text: string; remaining: number }>("/api/chat", {
        message,
        history,
        topicTitle: aiContextTopic ?? undefined,
        topicContext: aiContextTopic ? `The student is currently studying ${aiContextTopic}.` : undefined,
      });
      setMessages((prev) => [...prev, { role: "model", text: res.text }]);
      setRemaining(res.remaining);
    } catch (err) {
      setError((err as Error).message);
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }, [input, busy, messages, requireAuth, aiContextTopic]);

  if (!aiPanelOpen) return null;

  const suggestions = aiConfig?.suggestedPrompts?.length
    ? aiConfig.suggestedPrompts
    : [
        "Explain the OSI model with real-world examples",
        "How does SQL injection work and how do I prevent it?",
        "What is the incident response lifecycle?",
      ];

  return (
    <aside className="fixed bottom-0 right-0 top-16 z-40 flex w-full flex-col border-l border-slate-200 bg-white shadow-drawer dark:border-slate-800 dark:bg-[#111827] animate-slide-in sm:w-[420px]">
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-amber-400 text-white">
          <Bot className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            Rail AI <ShieldCheck className="h-3.5 w-3.5 text-sky-500" />
          </h2>
          <p className="truncate text-[11px] text-slate-500">
            {user
              ? remaining !== null
                ? `${remaining} messages left today`
                : `${aiConfig?.dailyMessageLimit ?? 30} messages/day`
              : "Sign in to chat"}
          </p>
        </div>
        <button onClick={() => setMessages([messages[0]])} title="Clear chat" className="btn-ghost h-8 w-8 p-0">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button onClick={() => setAiPanelOpen(false)} aria-label="Close Rail AI" className="btn-ghost h-8 w-8 p-0">
          <X className="h-4 w-4" />
        </button>
      </div>

      {aiContextTopic && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-400/10 dark:text-amber-300">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Context: <strong>{aiContextTopic}</strong></span>
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[95%] rounded-2xl px-3.5 py-2.5 text-sm",
                msg.role === "user"
                  ? "rounded-br-sm bg-sky-600 text-white"
                  : "rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              )}
            >
              {msg.role === "model" ? (
                <div className="prose-cyber text-[13px] leading-6">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{ pre: ({ children }) => <CodePre>{children}</CodePre> }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{msg.text}</p>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Rail AI is thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {messages.length === 1 && suggestions.length > 0 && (
        <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Suggested questions</p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.slice(0, 4).map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-full border border-slate-200 px-2.5 py-1 text-left text-[11px] text-slate-600 hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="px-4 pb-2 text-xs text-red-500">{error}</p>}

      <form
        onSubmit={(e) => { e.preventDefault(); send(); }}
        className="flex items-end gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={user ? "Ask a security question..." : "Sign in to ask..."}
          className="input max-h-32 resize-none py-2"
        />
        <button type="submit" disabled={busy || !input.trim()} className="btn-primary h-10 w-10 shrink-0 p-0">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </aside>
  );
}
