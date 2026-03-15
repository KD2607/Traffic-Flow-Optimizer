import { type SignalTiming } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Timer, Car, AlertTriangle, TrendingDown, TrendingUp } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

export function SignalCards({ timings }: { timings: SignalTiming[] }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {timings.map((t) => {
        const isGreen = t.phase === "GREEN";
        return (
          <div key={t.road} className={cn(
            "relative overflow-hidden rounded-2xl border transition-all duration-700",
            isGreen
              ? "bg-emerald-950/50 border-emerald-500/50 shadow-[0_0_28px_rgba(52,211,153,0.18)]"
              : "bg-red-950/40 border-red-500/30"
          )}>
            {/* Top glow bar */}
            <div className={cn(
              "h-1.5 w-full absolute top-0 left-0 transition-all duration-700",
              isGreen
                ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]"
                : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.7)]"
            )} />

            <div className="p-4 pt-5">
              {/* Header: road name + traffic light */}
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="font-bold text-base text-foreground">{t.road}</h4>
                  {t.waitWarning && (
                    <div className="flex items-center gap-1 text-amber-400 text-[10px] font-semibold mt-0.5">
                      <AlertTriangle className="w-3 h-3" /> Long queue!
                    </div>
                  )}
                </div>
                {/* Traffic light */}
                <div className="flex flex-col gap-1 p-1 bg-zinc-900 rounded-md border border-zinc-700">
                  <div className={cn("w-4 h-4 rounded-full transition-all duration-700",
                    !isGreen ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)]" : "bg-zinc-700")} />
                  <div className="w-4 h-4 rounded-full bg-zinc-700" />
                  <div className={cn("w-4 h-4 rounded-full transition-all duration-700",
                    isGreen ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" : "bg-zinc-700")} />
                </div>
              </div>

              {/* GO / STOP */}
              <div className={cn(
                "text-center text-xl font-black tracking-widest py-1 rounded-lg mb-3",
                isGreen ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10"
              )}>
                {isGreen ? "▶ GO" : "■ STOP"}
              </div>

              {/* Cars waiting + flow direction */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-muted-foreground text-xs">
                    <Car className="w-3.5 h-3.5" />
                    Waiting
                  </div>
                  <div className={cn("font-mono font-bold text-sm flex items-center gap-1",
                    isGreen ? "text-emerald-400" : "text-red-400")}>
                    {isGreen
                      ? <TrendingDown className="w-3.5 h-3.5" />
                      : <TrendingUp className="w-3.5 h-3.5" />}
                    <AnimatedNumber value={t.carsWaiting} />
                  </div>
                </div>

                {isGreen && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-muted-foreground text-xs">
                      <Timer className="w-3.5 h-3.5" />
                      Green for
                    </div>
                    <div className="font-mono font-bold text-sm text-foreground">
                      <AnimatedNumber value={t.greenTime} />s
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
