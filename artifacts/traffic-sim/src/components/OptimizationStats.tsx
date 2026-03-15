import { type OptimizationResult } from "@workspace/api-client-react";
import { Activity, CheckCircle2, TrendingUp } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

export function OptimizationStats({ opt }: { opt: OptimizationResult }) {
  const isOptimal = opt.status === "Optimal";
  
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="font-display font-medium text-muted-foreground">Optimizer Status</h3>
        </div>
        <div className="flex items-center gap-3">
          {isOptimal ? (
            <CheckCircle2 className="w-8 h-8 text-success" />
          ) : (
            <Activity className="w-8 h-8 text-amber-500" />
          )}
          <div>
            <div className="text-2xl font-bold text-foreground tracking-tight">
              {opt.status}
            </div>
            <div className="text-sm text-success">Constraints Satisfied</div>
          </div>
        </div>
      </div>

      <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="font-display font-medium text-muted-foreground">Max Throughput</h3>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold font-mono text-primary glow-text-primary">
            <AnimatedNumber value={opt.totalThroughput} />
          </span>
          <span className="text-muted-foreground font-medium">cars / cycle</span>
        </div>
      </div>
    </div>
  );
}
