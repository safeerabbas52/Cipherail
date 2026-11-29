"use client";

import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Link2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { removeDoc, reorderDocs, upsertDoc } from "@/lib/firestore";
import {
  ROLE_LABELS,
  TIER_LABELS,
  type CareerRole,
  type RoadmapEdge,
  type RoadmapNode,
  type RoadmapPhase,
  type Tier,
} from "@/lib/types";
import { uid } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { EmptyState, Field, Notice, SectionHeader } from "./ui";

type SubTab = "phases" | "nodes" | "edges";

export function RoadmapManager({ onEditGuide }: { onEditGuide: (id: string) => void }) {
  const { phases, nodes, edges } = useData();
  const [sub, setSub] = useState<SubTab>("nodes");
  const [notice, setNotice] = useState("");
  const [phaseForm, setPhaseForm] = useState<RoadmapPhase | null>(null);
  const [nodeForm, setNodeForm] = useState<RoadmapNode | null>(null);
  const [edgeForm, setEdgeForm] = useState<RoadmapEdge | null>(null);
  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("all");

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const newPhase = (): RoadmapPhase => ({
    id: uid("phase"),
    title: "",
    subtitle: "",
    order: phases.length,
    color: "#FACC15",
    icon: "Shield",
  });

  const newNode = (): RoadmapNode => ({
    id: uid("node"),
    title: "",
    phaseId: phases[0]?.id ?? "phase-1",
    tier: "sub",
    roles: ["red", "blue"],
    order: nodes.length,
    position: { x: 120, y: 200 + nodes.length * 120 },
    summary: "",
    studyGuide: { overview: "", realWorld: "", keyConcepts: [], commands: [], resources: [] },
  });

  const newEdge = (): RoadmapEdge => ({
    id: uid("edge"),
    source: nodes[0]?.id ?? "",
    target: nodes[1]?.id ?? "",
  });

  const filteredNodes = useMemo(
    () =>
      nodes
        .filter((n) => phaseFilter === "all" || n.phaseId === phaseFilter)
        .filter((n) => n.title.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => a.phaseId.localeCompare(b.phaseId) || a.order - b.order),
    [nodes, phaseFilter, search]
  );

  const savePhase = async (p: RoadmapPhase) => {
    if (!p.title.trim()) return;
    await upsertDoc("phases", p);
    setPhaseForm(null);
    flash("Phase saved.");
  };

  const saveNode = async (n: RoadmapNode) => {
    if (!n.title.trim()) return;
    await upsertDoc("roadmapNodes", n);
    setNodeForm(null);
    flash("Node saved.");
  };

  const saveEdge = async (e: RoadmapEdge) => {
    if (!e.source || !e.target || e.source === e.target) return;
    await upsertDoc("roadmapEdges", { ...e, id: e.id || uid("edge") });
    setEdgeForm(null);
    flash("Connection saved.");
  };

  const move = async (n: RoadmapNode, direction: -1 | 1) => {
    const siblings = nodes
      .filter((x) => x.phaseId === n.phaseId)
      .sort((a, b) => a.order - b.order);
    const index = siblings.findIndex((x) => x.id === n.id);
    const swap = siblings[index + direction];
    if (!swap) return;
    await reorderDocs("roadmapNodes", [n.id, swap.id]);
    // reorderDocs sets incremental indices from 0, so restore both to sibling slots.
    await upsertDoc("roadmapNodes", { ...n, order: swap.order });
    await upsertDoc("roadmapNodes", { ...swap, order: n.order });
    flash("Order updated.");
  };

  return (
    <div>
      <SectionHeader
        title="Roadmap & Node Manager"
        description="Build phases, topics, tiers, career-role tags and connections."
        action={
          <div className="flex gap-2">
            <button onClick={() => setPhaseForm(newPhase())} className="btn-outline"><Plus className="h-4 w-4" /> Phase</button>
            <button onClick={() => setNodeForm(newNode())} className="btn-primary"><Plus className="h-4 w-4" /> Node</button>
          </div>
        }
      />
      {notice && <Notice kind="success">{notice}</Notice>}

      <div className="mb-4 flex gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827]">
        {(["nodes", "phases", "edges"] as SubTab[]).map((s) => (
          <button
            key={s}
            onClick={() => setSub(s)}
            className={cn("flex-1 rounded-md px-3 py-2 text-xs font-semibold capitalize", sub === s ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-500")}
          >
            {s} ({s === "nodes" ? nodes.length : s === "phases" ? phases.length : edges.length})
          </button>
        ))}
      </div>

      {sub === "nodes" && (
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <input className="input max-w-xs" placeholder="Search nodes..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="input max-w-xs" value={phaseFilter} onChange={(e) => setPhaseFilter(e.target.value)}>
              <option value="all">All phases</option>
              {phases.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>
          {filteredNodes.length === 0 ? <EmptyState>No nodes found.</EmptyState> : (
            <div className="space-y-2">
              {filteredNodes.map((n) => (
                <div key={n.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827]">
                  <span className={cn("h-8 w-1.5 shrink-0 rounded-full", n.tier === "core" ? "bg-amber-400" : n.tier === "optional" ? "bg-slate-300 dark:bg-slate-600" : "bg-sky-400")} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {phases.find((p) => p.id === n.phaseId)?.title ?? n.phaseId} · {TIER_LABELS[n.tier]} · {n.roles.map((r) => ROLE_LABELS[r]).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => move(n, -1)} title="Move up" className="btn-ghost h-8 w-8 p-0"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button onClick={() => move(n, 1)} title="Move down" className="btn-ghost h-8 w-8 p-0"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button onClick={() => onEditGuide(n.id)} title="Edit study guide" className="btn-ghost h-8 w-8 p-0"><BookOpen className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setNodeForm({ ...n })} title="Edit node" className="btn-ghost h-8 w-8 p-0"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => confirm(`Delete "${n.title}"? Its connections will remain and should be removed separately.`) && removeDoc("roadmapNodes", n.id)} title="Delete" className="btn-ghost h-8 w-8 p-0 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {sub === "phases" && (
        <div className="space-y-2">
          {[...phases].sort((a, b) => a.order - b.order).map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
              <span className="h-10 w-1.5 rounded-full" style={{ backgroundColor: p.color }} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.title}</p>
                <p className="truncate text-xs text-slate-500">{p.subtitle}</p>
              </div>
              <span className="chip bg-slate-100 text-slate-500 dark:bg-slate-800">#{p.order + 1}</span>
              <button onClick={() => setPhaseForm({ ...p })} className="btn-ghost h-8 w-8 p-0"><Pencil className="h-3.5 w-3.5" /></button>
              <button onClick={() => confirm(`Delete phase "${p.title}"?`) && removeDoc("phases", p.id)} className="btn-ghost h-8 w-8 p-0 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      )}

      {sub === "edges" && (
        <div>
          <div className="mb-3 flex justify-end">
            <button onClick={() => setEdgeForm(newEdge())} className="btn-primary"><Plus className="h-4 w-4" /> Add connection</button>
          </div>
          {edges.length === 0 ? <EmptyState>No connections yet.</EmptyState> : (
            <div className="space-y-2">
              {edges.map((e) => (
                <div key={e.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-800 dark:bg-[#111827]">
                  <Link2 className="h-4 w-4 shrink-0 text-sky-500" />
                  <span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200">
                    {nodes.find((n) => n.id === e.source)?.title ?? e.source}
                    <span className="mx-2 text-slate-400">→</span>
                    {nodes.find((n) => n.id === e.target)?.title ?? e.target}
                  </span>
                  {e.label && <span className="chip bg-slate-100 text-slate-500 dark:bg-slate-800">{e.label}</span>}
                  <button onClick={() => setEdgeForm({ ...e })} className="btn-ghost h-8 w-8 p-0"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => removeDoc("roadmapEdges", e.id)} className="btn-ghost h-8 w-8 p-0 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <Modal open={!!phaseForm} onClose={() => setPhaseForm(null)} title={phaseForm?.title ? "Edit phase" : "New phase"} className="max-w-lg">
        {phaseForm && (
          <div className="space-y-4 p-6">
            <Field label="Title"><input className="input" value={phaseForm.title} onChange={(e) => setPhaseForm({ ...phaseForm, title: e.target.value })} /></Field>
            <Field label="Subtitle"><input className="input" value={phaseForm.subtitle} onChange={(e) => setPhaseForm({ ...phaseForm, subtitle: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Color"><input type="color" className="input h-10 p-1" value={phaseForm.color} onChange={(e) => setPhaseForm({ ...phaseForm, color: e.target.value })} /></Field>
              <Field label="Icon name"><input className="input" value={phaseForm.icon} onChange={(e) => setPhaseForm({ ...phaseForm, icon: e.target.value })} /></Field>
            </div>
            <Field label="Order"><input type="number" className="input" value={phaseForm.order} onChange={(e) => setPhaseForm({ ...phaseForm, order: Number(e.target.value) })} /></Field>
            <div className="flex justify-end gap-2"><button onClick={() => setPhaseForm(null)} className="btn-outline">Cancel</button><button onClick={() => savePhase(phaseForm)} className="btn-primary">Save phase</button></div>
          </div>
        )}
      </Modal>

      <Modal open={!!nodeForm} onClose={() => setNodeForm(null)} title={nodes.some((n) => n.id === nodeForm?.id) ? "Edit node" : "New node"} className="max-w-2xl">
        {nodeForm && (
          <div className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title"><input className="input" value={nodeForm.title} onChange={(e) => setNodeForm({ ...nodeForm, title: e.target.value })} /></Field>
              <Field label="Phase">
                <select className="input" value={nodeForm.phaseId} onChange={(e) => setNodeForm({ ...nodeForm, phaseId: e.target.value })}>
                  {phases.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Short summary"><textarea rows={2} className="input" value={nodeForm.summary} onChange={(e) => setNodeForm({ ...nodeForm, summary: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Tier">
                <select className="input" value={nodeForm.tier} onChange={(e) => setNodeForm({ ...nodeForm, tier: e.target.value as Tier })}>
                  {(Object.keys(TIER_LABELS) as Tier[]).map((t) => <option key={t} value={t}>{TIER_LABELS[t]}</option>)}
                </select>
              </Field>
              <Field label="Order"><input type="number" className="input" value={nodeForm.order} onChange={(e) => setNodeForm({ ...nodeForm, order: Number(e.target.value) })} /></Field>
              <Field label="Position X / Y" hint="Canvas placement">
                <div className="flex gap-2">
                  <input type="number" className="input" value={nodeForm.position.x} onChange={(e) => setNodeForm({ ...nodeForm, position: { ...nodeForm.position, x: Number(e.target.value) } })} />
                  <input type="number" className="input" value={nodeForm.position.y} onChange={(e) => setNodeForm({ ...nodeForm, position: { ...nodeForm.position, y: Number(e.target.value) } })} />
                </div>
              </Field>
            </div>
            <Field label="Career role tags">
              <div className="flex flex-wrap gap-3">
                {(Object.keys(ROLE_LABELS) as CareerRole[]).map((r) => (
                  <label key={r} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={nodeForm.roles.includes(r)}
                      onChange={(e) => setNodeForm({
                        ...nodeForm,
                        roles: e.target.checked ? [...nodeForm.roles, r] : nodeForm.roles.filter((x) => x !== r),
                      })}
                    />
                    {ROLE_LABELS[r]}
                  </label>
                ))}
              </div>
            </Field>
            <div className="flex justify-end gap-2"><button onClick={() => setNodeForm(null)} className="btn-outline">Cancel</button><button onClick={() => saveNode(nodeForm)} className="btn-primary">Save node</button></div>
          </div>
        )}
      </Modal>

      <Modal open={!!edgeForm} onClose={() => setEdgeForm(null)} title="Connection" className="max-w-lg">
        {edgeForm && (
          <div className="space-y-4 p-6">
            <Field label="From">
              <select className="input" value={edgeForm.source} onChange={(e) => setEdgeForm({ ...edgeForm, source: e.target.value })}>
                {nodes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
              </select>
            </Field>
            <Field label="To">
              <select className="input" value={edgeForm.target} onChange={(e) => setEdgeForm({ ...edgeForm, target: e.target.value })}>
                {nodes.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
              </select>
            </Field>
            <Field label="Label (optional)"><input className="input" value={edgeForm.label ?? ""} onChange={(e) => setEdgeForm({ ...edgeForm, label: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><button onClick={() => setEdgeForm(null)} className="btn-outline">Cancel</button><button onClick={() => saveEdge(edgeForm)} className="btn-primary">Save connection</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
