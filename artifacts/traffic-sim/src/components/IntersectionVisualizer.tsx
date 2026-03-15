import { type TrafficState } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Car, AlertTriangle } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

interface Props {
  state: TrafficState;
}

function TrafficLight({ isGreen }: { isGreen: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 p-1.5 rounded-lg bg-zinc-900 border-2 border-zinc-700 shadow-lg">
      <div className={cn(
        "w-5 h-5 rounded-full transition-all duration-700",
        !isGreen ? "bg-red-500 shadow-[0_0_12px_5px_rgba(239,68,68,0.8)]" : "bg-zinc-700"
      )} />
      <div className="w-5 h-5 rounded-full bg-zinc-700" />
      <div className={cn(
        "w-5 h-5 rounded-full transition-all duration-700",
        isGreen ? "bg-emerald-400 shadow-[0_0_12px_5px_rgba(52,211,153,0.8)]" : "bg-zinc-700"
      )} />
    </div>
  );
}

export function IntersectionVisualizer({ state }: Props) {
  const getSignal = (road: string) => state.signalTimings.find(s => s.road === road);

  const isPhaseA = (state.optimization.phaseName ?? "Phase A").startsWith("Phase A");

  const RoadBox = ({
    road,
    direction,
  }: {
    road: string;
    direction: "top" | "bottom" | "left" | "right";
  }) => {
    const signal = getSignal(road);
    const isGreen = signal?.phase === "GREEN";
    const cars = signal?.carsWaiting ?? 0;
    const warning = signal?.waitWarning ?? false;

    const isVertical = direction === "top" || direction === "bottom";

    return (
      <div className={cn(
        "flex items-center justify-center gap-2",
        isVertical ? "flex-col" : "flex-row",
        direction === "bottom" && "flex-col-reverse",
        direction === "right" && "flex-row-reverse",
      )}>
        <TrafficLight isGreen={isGreen} />

        <div className="flex flex-col items-center gap-0.5">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{road}</span>
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-mono font-bold",
            warning
              ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
              : isGreen
                ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                : "bg-red-500/10 border-red-400/20 text-red-300"
          )}>
            {warning && <AlertTriangle className="w-3 h-3" />}
            <Car className="w-3 h-3" />
            <AnimatedNumber value={cars} />
          </div>
          <div className={cn(
            "text-[10px] font-black tracking-widest px-1.5 py-0.5 rounded",
            isGreen ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10"
          )}>
            {isGreen ? "GO" : "STOP"}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="glass-panel rounded-2xl p-6">
      {/* Phase label */}
      <div className="text-center mb-4">
        <div className={cn(
          "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold border",
          isPhaseA
            ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
            : "bg-blue-500/15 border-blue-400/30 text-blue-300"
        )}>
          <span className={cn("w-2 h-2 rounded-full animate-pulse",
            isPhaseA ? "bg-emerald-400" : "bg-blue-400")} />
          {isPhaseA ? "Phase A: North + South moving" : "Phase B: East + West moving"}
        </div>
      </div>

      {/* Intersection grid */}
      <div className="grid grid-cols-[1fr_auto_1fr] grid-rows-[auto_auto_auto] gap-3 place-items-center">
        {/* Row 1: top-left empty | North | top-right empty */}
        <div />
        <RoadBox road="North" direction="top" />
        <div />

        {/* Row 2: West | intersection center | East */}
        <RoadBox road="West" direction="left" />
        <div className="w-20 h-20 rounded-xl bg-zinc-800/80 border-2 border-white/10 relative flex items-center justify-center shadow-inner">
          <div className="absolute inset-0 bg-primary/5 rounded-xl" />
          <div className="absolute top-1/2 left-0 right-0 h-px bg-white/10" />
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/10" />
          {/* Moving cars animation */}
          {isPhaseA ? (
            <div className="text-emerald-400 text-xl animate-bounce">↕</div>
          ) : (
            <div className="text-blue-400 text-xl animate-bounce">↔</div>
          )}
        </div>
        <RoadBox road="East" direction="right" />

        {/* Row 3: bottom-left empty | South | bottom-right empty */}
        <div />
        <RoadBox road="South" direction="bottom" />
        <div />
      </div>
    </div>
  );
}
