"use client";

import { Download, FileJson, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { exportBackup, importBackup } from "@/lib/firestore";
import { Notice, SectionHeader } from "./ui";

export function BackupManager() {
  const [notice, setNotice] = useState("");
  const [kind, setKind] = useState<"success" | "error">("success");
  const [busy, setBusy] = useState(false);
  const [json, setJson] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const flash = (m: string, k: "success" | "error" = "success") => {
    setNotice(m);
    setKind(k);
    setTimeout(() => setNotice(""), 5000);
  };

  const download = async () => {
    setBusy(true);
    try {
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cyberpath-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setJson(JSON.stringify(data, null, 2));
      flash(`Backup exported (${Object.keys(data).length} collections).`);
    } catch (err) {
      flash(`Export failed: ${(err as Error).message}`, "error");
    } finally {
      setBusy(false);
    }
  };

  const restore = async (raw: string) => {
    if (!raw.trim()) return;
    setBusy(true);
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown[]>;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Expected a JSON object keyed by collection name.");
      }
      if (!confirm("Restore this backup? Existing documents with matching IDs will be overwritten.")) return;
      await importBackup(parsed);
      flash("Backup restored successfully. Refresh to see all changes.");
    } catch (err) {
      flash(`Restore failed: ${(err as Error).message}`, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <SectionHeader title="Bulk JSON Backup & Restore" description="Export the entire curriculum, or restore/update content at scale." />
      {notice && <Notice kind={kind}>{notice}</Notice>}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="panel p-5">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Download className="h-4 w-4 text-sky-500" /> Export</h3>
          <p className="mb-4 text-xs leading-6 text-slate-500">
            Downloads phases, nodes, edges, cheatsheets, challenges, hidden flags, briefings, reports, announcements, AI config and site settings as one JSON file. User accounts and personal progress are intentionally excluded.
          </p>
          <button onClick={download} disabled={busy} className="btn-primary"><Download className="h-4 w-4" /> {busy ? "Working..." : "Download JSON backup"}</button>
          {json && <textarea readOnly value={json} rows={6} className="input mt-4 font-mono text-[10px]" />}
        </div>

        <div className="panel p-5">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"><Upload className="h-4 w-4 text-amber-500" /> Import / Restore</h3>
          <p className="mb-4 text-xs leading-6 text-slate-500">Upload a previously exported JSON file or paste its contents below. Documents are written by ID in a batched operation.</p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const text = await file.text();
              setJson(text);
              await restore(text);
              e.target.value = "";
            }}
          />
          <div className="flex gap-2">
            <button onClick={() => fileRef.current?.click()} className="btn-outline"><FileJson className="h-4 w-4" /> Choose file</button>
            <button onClick={() => restore(json)} disabled={!json.trim() || busy} className="btn-amber"><Upload className="h-4 w-4" /> Restore</button>
          </div>
          <textarea
            value={json}
            onChange={(e) => setJson(e.target.value)}
            rows={6}
            placeholder="Paste backup JSON here..."
            className="input mt-4 font-mono text-[10px]"
          />
        </div>
      </div>
    </div>
  );
}
