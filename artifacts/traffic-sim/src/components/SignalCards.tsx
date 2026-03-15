import { type SignalTiming } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Timer, ArrowRightLeft, AlertTriangle } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

export function SignalCards({ timings }: { timings: SignalTiming[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {timings.map((t) => {
        const isGreen = t.phase === "GREEN";
        return (
          <div key={t.road} className={cn(
            "relative overflow-hidden rounded-2xl border transition-all duration-500",
            isGreen
              ? "bg-emerald-950/40 border-emerald-500/40 shadow-[0_0_24px_rgba(52,211,153,0.12)]"
              : "bg-red-950/40 border-red-500/40 shadow-[0_0_24px_rgba(239,68,68,0.12)]"
          )}>
            {/* Top bar */}
            <div className={cn(
              "h-1.5 w-full absolute top-0 left-0 transition-colors duration-500",
              isGreen
                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"
            )} />

            <div className="p-4 sm:p-5 pt-5">
              {/* Header row */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-display font-bold text-lg text-foreground">{t.road}</h4>
                  {t.waitWarning && (
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-medium mt-0.5">
                      <AlertTriangle className="w-3 h-3" />
                      High queue
                    </div>
                  )}
                </div>

                {/* Big traffic light indicator */}
                <div className="flex flex-col gap-1 p-1.5 bg-zinc-900 rounded-lg border border-zinc-700">
                  <div className={cn(
                    "w-5 h-5 rounded-full transition-all duration-500",
                    !isGreen
                      ? "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.9)]"
                      : "bg-zinc-700"
                  )} />
                  <div className="w-5 h-5 rounded-full bg-zinc-700" />
                  <div className={cn(
                    "w-5 h-5 rounded-full transition-all duration-500",
                    isGreen
                      ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]"
                      : "bg-zinc-700"
                  )} />
                </div>
              </div>

              {/* GO / STOP label */}
              <div className={cn(
                "text-center text-2xl font-black tracking-widest mb-4 rounded-lg py-1",
                isGreen
                  ? "text-emerald-400 bg-emerald-500/10"
                  : "text-red-400 bg-red-500/10"
              )}>
                {isGreen ? "GO" : "STOP"}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Timer className="w-3.5 h-3.5" />
                    <span className="text-xs">Green time</span>
                  </div>
                  <div className="font-mono font-bold text-sm text-foreground">
                    <AnimatedNumber value={t.greenTime} />s
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span className="text-xs">Cars through</span>
                  </div>
                  <div className="font-mono font-bold text-sm text-foreground">
                    <AnimatedNumber value={t.carsAllowed} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
