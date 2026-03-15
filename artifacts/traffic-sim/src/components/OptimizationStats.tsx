import { type OptimizationResult } from "@workspace/api-client-react";
import { Activity, TrendingUp, Timer, ArrowLeftRight } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

export function OptimizationStats({ opt }: { opt: OptimizationResult }) {
  const phaseName = opt.phaseName ?? "Phase A — N+S Green";
  const isPhaseA = phaseName.startsWith("Phase A");
  const nsDur = opt.nsDuration ?? 30;
  const ewDur = opt.ewDuration ?? 30;
  const remaining = opt.phaseTimeRemaining ?? 30;
  const currentDur = isPhaseA ? nsDur : ewDur;
  const progressPct = Math.max(2, Math.min(100, (remaining / currentDur) * 100));

  return (
    <div className="space-y-4">
      {/* Phase + countdown bar */}
      <div className="glass-panel p-5 rounded-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Active Phase</span>
          </div>
          <span className="font-mono text-2xl font-bold text-foreground tabular-nums">
            <AnimatedNumber value={remaining} />s
          </span>
        </div>

        <div className="text-base font-bold text-foreground mb-3">{phaseName}</div>

        {/* Countdown progress bar — shrinks as time runs out */}
        <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-1000"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* NS / EW split labels */}
        <div className="flex justify-between mt-2 text-xs text-muted-foreground font-mono">
          <span className={isPhaseA ? "text-emerald-400 font-bold" : ""}>N+S: {nsDur}s</span>
          <span className={!isPhaseA ? "text-emerald-400 font-bold" : ""}>E+W: {ewDur}s</span>
        </div>
      </div>

      {/* Throughput + status row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-muted-foreground">LP Status</span>
          </div>
          <div>
            <div className="text-xl font-bold text-foreground capitalize">{opt.status}</div>
            <div className="text-xs text-emerald-400 mt-0.5">Constraints satisfied</div>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-muted-foreground">Cycle Throughput</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold font-mono text-primary">
              <AnimatedNumber value={opt.totalThroughput} />
            </span>
            <span className="text-xs text-muted-foreground">cars / cycle</span>
          </div>
        </div>
      </div>

      {/* LP phase split visualization */}
      <div className="glass-panel p-4 rounded-2xl">
        <div className="flex items-center gap-2 mb-3">
          <ArrowLeftRight className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">LP Green Time Split</span>
        </div>
        <div className="flex gap-1 h-6 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 flex items-center justify-center text-xs font-bold text-white transition-all duration-700"
            style={{ width: `${(nsDur / (nsDur + ewDur)) * 100}%` }}
          >
            N+S
          </div>
          <div
            className="h-full bg-blue-500 flex items-center justify-center text-xs font-bold text-white transition-all duration-700"
            style={{ width: `${(ewDur / (nsDur + ewDur)) * 100}%` }}
          >
            E+W
          </div>
        </div>
        <div className="flex justify-between mt-1 text-xs text-muted-foreground">
          <span>North+South: {nsDur}s green</span>
          <span>East+West: {ewDur}s green</span>
        </div>
      </div>
    </div>
  );
}
