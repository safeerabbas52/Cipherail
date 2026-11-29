"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "@/lib/utils";

export interface PhaseNodeData extends Record<string, unknown> {
  title: string;
  subtitle?: string;
  color?: string;
  step?: number;
  root?: boolean;
}

function PhaseNodeCardInner({ data }: NodeProps) {
  const d = data as PhaseNodeData;

  return (
    <div
      className={cn(
        "relative w-[230px] rounded-lg border-2 px-3 py-2.5 shadow-sm",
        d.root
          ? "border-blue-800 bg-blue-600 text-white"
          : "border-blue-500 bg-blue-100 text-slate-900 dark:border-blue-500/70 dark:bg-blue-500/20 dark:text-white"
      )}
    >
      <Handle id="left" type="target" position={Position.Left} className="!h-1 !w-1 !border-0 !bg-transparent" />
      <Handle id="top" type="target" position={Position.Top} className="!h-1 !w-1 !border-0 !bg-transparent" />
      <Handle id="right" type="source" position={Position.Right} className="!h-1 !w-1 !border-0 !bg-transparent" />
      <Handle id="bottom" type="source" position={Position.Bottom} className="!h-1 !w-1 !border-0 !bg-transparent" />
      {d.step !== undefined && (
        <span className="mb-1 inline-block rounded bg-blue-600/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-blue-700 dark:bg-sky-400/20 dark:text-sky-300">
          Step {d.step}
        </span>
      )}
      <p className="text-[12px] font-bold uppercase leading-tight tracking-wide">{d.title}</p>
      {d.subtitle ? <p className="mt-0.5 text-[10px] opacity-70">{d.subtitle}</p> : null}
    </div>
  );
}

export const PhaseNodeCard = memo(PhaseNodeCardInner);
