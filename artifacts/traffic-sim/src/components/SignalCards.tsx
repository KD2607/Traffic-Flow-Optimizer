import { type SignalTiming } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Timer, ArrowRightLeft } from "lucide-react";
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
              ? "bg-success/10 border-success/30 shadow-[0_0_30px_rgba(16,185,129,0.15)]" 
              : "bg-destructive/5 border-destructive/20"
          )}>
            {/* Top color bar indicator */}
            <div className={cn(
              "h-1 w-full absolute top-0 left-0 transition-colors duration-500",
              isGreen ? "bg-success glow-box-success" : "bg-destructive glow-box-destructive"
            )} />
            
            <div className="p-4 sm:p-5">
              <div className="flex justify-between items-start mb-4">
                <h4 className="font-display font-bold text-lg text-foreground">{t.road}</h4>
                <div className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider",
                  isGreen ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                )}>
                  {t.phase}
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Timer className="w-4 h-4" />
                    <span className="text-sm">Time</span>
                  </div>
                  <div className="font-mono font-bold text-foreground">
                    <AnimatedNumber value={t.greenTime} />s
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <ArrowRightLeft className="w-4 h-4" />
                    <span className="text-sm">Flow</span>
                  </div>
                  <div className="font-mono font-bold text-foreground">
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
