"use client";

import { Check, ExternalLink, Link2, Trash2 } from "lucide-react";
import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { removeDoc, upsertDoc } from "@/lib/firestore";
import type { BrokenLinkReport } from "@/lib/types";
import { EmptyState, Field, Notice, SectionHeader } from "./ui";

export function ReportsManager() {
  const { reports, nodes } = useData();
  const [fixing, setFixing] = useState<BrokenLinkReport | null>(null);
  const [newUrl, setNewUrl] = useState("");
  const [notice, setNotice] = useState("");
  const flash = (m: string) => { setNotice(m); setTimeout(() => setNotice(""), 3500); };

  const resolve = async (report: BrokenLinkReport, updateLink: boolean) => {
    if (updateLink && newUrl.trim() && report.nodeId) {
      const node = nodes.find((n) => n.id === report.nodeId);
      if (node) {
        await upsertDoc("roadmapNodes", {
          ...node,
          studyGuide: {
            ...node.studyGuide,
            resources: node.studyGuide.resources.map((r) =>
              r.id === report.resourceId || r.url === report.resourceUrl
                ? { ...r, url: newUrl.trim() }
                : r
            ),
          },
        });
      }
    }
    await upsertDoc("reports", { ...report, status: "resolved", resolvedAt: new Date().toISOString() });
    setFixing(null);
    flash(updateLink ? "Link updated and report resolved." : "Report marked as resolved.");
  };

  const openFix = (r: BrokenLinkReport) => { setFixing(r); setNewUrl(r.resourceUrl); };

  return (
    <div>
      <SectionHeader title="User Reports & Broken Link Queue" description="Review submitted broken links and fix them in one click." />
      {notice && <Notice kind="success">{notice}</Notice>}

      {reports.length === 0 ? <EmptyState>No reports submitted yet.</EmptyState> : (
        <div className="space-y-2">
          {reports.map((r) => (
            <div key={r.id} className={`rounded-xl border p-4 ${r.status === "open" ? "border-red-200 bg-red-50/50 dark:border-red-500/20 dark:bg-red-500/5" : "border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"}`}>
              <div className="flex flex-wrap items-start gap-3">
                <Link2 className={`mt-0.5 h-4 w-4 shrink-0 ${r.status === "open" ? "text-red-500" : "text-emerald-500"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.nodeTitle}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{r.reason || "No reason provided."}</p>
                  <a href={r.resourceUrl} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 truncate text-[11px] text-sky-600 hover:underline dark:text-sky-400">
                    {r.resourceUrl} <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Reported by {r.reporterEmail || r.reporterUid} · {new Date(r.createdAt).toLocaleString()}
                  </p>
                </div>
                <span className={`chip ${r.status === "open" ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"}`}>{r.status}</span>
              </div>
              {r.status === "open" && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <button onClick={() => openFix(r)} className="btn-amber h-8 text-xs"><Link2 className="h-3.5 w-3.5" /> Edit link & resolve</button>
                  <button onClick={() => resolve(r, false)} className="btn-outline h-8 text-xs"><Check className="h-3.5 w-3.5" /> Resolve without change</button>
                  <button onClick={() => removeDoc("reports", r.id)} className="btn-ghost ml-auto h-8 text-xs text-red-500"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={!!fixing} onClose={() => setFixing(null)} title="Fix broken link" className="max-w-lg">
        {fixing && (
          <div className="space-y-4 p-6">
            <p className="text-sm text-slate-600 dark:text-slate-300">Topic: <strong>{fixing.nodeTitle}</strong></p>
            <Field label="Current URL"><input className="input" value={fixing.resourceUrl} readOnly /></Field>
            <Field label="Corrected URL"><input className="input" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} /></Field>
            <p className="text-xs text-slate-500">What the reporter said: {fixing.reason || "—"}</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setFixing(null)} className="btn-outline">Cancel</button>
              <button onClick={() => resolve(fixing, true)} disabled={!newUrl.trim()} className="btn-primary">Update link & resolve</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
