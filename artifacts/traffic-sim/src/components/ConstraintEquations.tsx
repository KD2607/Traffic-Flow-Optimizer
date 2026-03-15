import { type Constraint } from "@workspace/api-client-react";
import { Terminal } from "lucide-react";

export function ConstraintEquations({ constraints }: { constraints: Constraint[] }) {
  return (
    <div className="bg-[#0D1117] rounded-xl border border-white/10 overflow-hidden font-mono text-sm relative">
      <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border-b border-white/10">
        <Terminal className="w-4 h-4 text-muted-foreground" />
        <span className="text-xs text-muted-foreground uppercase tracking-wider">LP Optimizer Config</span>
      </div>
      <div className="p-4 space-y-3">
        {constraints.map((c, i) => (
          <div key={i} className="flex flex-col sm:flex-row sm:items-baseline gap-2">
            <div className="text-primary w-16 shrink-0 font-bold">[{c.road}]</div>
            <div className="text-emerald-400 break-all">{c.equation}</div>
            <div className="text-muted-foreground/60 text-xs sm:ml-auto">
              // {c.description}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
