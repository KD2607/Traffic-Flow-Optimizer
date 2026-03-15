import { type TrafficState } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Car, AlertTriangle } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

interface Props {
  state: TrafficState;
}

function TrafficLight({ isGreen, size = "md" }: { isGreen: boolean; size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: { box: "w-7 h-16 gap-1 p-1", dot: "w-5 h-5" },
    md: { box: "w-9 h-20 gap-1.5 p-1.5", dot: "w-6 h-6" },
    lg: { box: "w-11 h-24 gap-2 p-2", dot: "w-7 h-7" },
  };
  const s = sizes[size];
  return (
    <div className={cn("flex flex-col items-center rounded-lg bg-zinc-900 border-2 border-zinc-700 shadow-xl", s.box)}>
      {/* Red light */}
      <div className={cn(
        "rounded-full transition-all duration-500",
        s.dot,
        !isGreen
          ? "bg-red-500 shadow-[0_0_14px_4px_rgba(239,68,68,0.8)]"
          : "bg-zinc-700"
      )} />
      {/* Amber light (always off in simplified model) */}
      <div className={cn("rounded-full bg-zinc-700", s.dot)} />
      {/* Green light */}
      <div className={cn(
        "rounded-full transition-all duration-500",
        s.dot,
        isGreen
          ? "bg-emerald-400 shadow-[0_0_14px_4px_rgba(52,211,153,0.8)]"
          : "bg-zinc-700"
      )} />
    </div>
  );
}

export function IntersectionVisualizer({ state }: Props) {
  const getSignal = (road: string) => state.signalTimings.find(s => s.road === road);

  const RoadLabel = ({
    direction,
    cars,
    warning,
    position,
  }: {
    direction: string;
    cars: number;
    warning: boolean;
    position: "top" | "bottom" | "left" | "right";
  }) => {
    const signal = getSignal(direction);
    const isGreen = signal?.phase === "GREEN";

    const posClass = {
      top: "flex-col items-center",
      bottom: "flex-col-reverse items-center",
      left: "flex-row items-center",
      right: "flex-row-reverse items-center",
    }[position];

    return (
      <div className={cn("flex gap-3", posClass)}>
        <TrafficLight isGreen={isGreen} size="md" />
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{direction}</span>
          <div className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full border shadow-md text-sm font-mono font-bold",
            warning
              ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
              : "bg-card/80 border-white/10 text-foreground"
          )}>
            {warning && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
            <Car className="w-3.5 h-3.5 text-muted-foreground" />
            <AnimatedNumber value={cars} />
          </div>
          <div className={cn(
            "text-[10px] font-semibold px-2 py-0.5 rounded-full",
            isGreen ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
          )}>
            {isGreen ? "GO" : "STOP"}
          </div>
        </div>
      </div>
    );
  };

  const north = getSignal("North");
  const south = getSignal("South");
  const east = getSignal("East");
  const west = getSignal("West");

  return (
    <div className="glass-panel rounded-2xl p-6 flex flex-col items-center gap-4">
      {/* North */}
      <RoadLabel
        direction="North"
        cars={state.carsWaiting.North}
        warning={!!north?.waitWarning}
        position="top"
      />

      {/* Middle row: West | Intersection | East */}
      <div className="flex items-center gap-4 w-full justify-center">
        <RoadLabel
          direction="West"
          cars={state.carsWaiting.West}
          warning={!!west?.waitWarning}
          position="left"
        />

        {/* Intersection box */}
        <div className="relative w-28 h-28 rounded-xl bg-zinc-800/80 border-2 border-white/10 flex items-center justify-center shadow-inner flex-shrink-0">
          <div className="absolute inset-0 bg-primary/5 rounded-xl" />
          {/* Road lines */}
          <div className="absolute top-1/2 left-0 right-0 h-px bg-white/10" />
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/10" />
          <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40 z-10">
            X
          </div>
        </div>

        <RoadLabel
          direction="East"
          cars={state.carsWaiting.East}
          warning={!!east?.waitWarning}
          position="right"
        />
      </div>

      {/* South */}
      <RoadLabel
        direction="South"
        cars={state.carsWaiting.South}
        warning={!!south?.waitWarning}
        position="bottom"
      />
    </div>
  );
}
