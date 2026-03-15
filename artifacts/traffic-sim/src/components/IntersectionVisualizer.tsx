import { type TrafficState } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { Car, Navigation } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";

interface Props {
  state: TrafficState;
}

export function IntersectionVisualizer({ state }: Props) {
  const getSignal = (road: string) => state.signalTimings.find(s => s.road === road);
  
  const RoadSegment = ({ direction, cars, isVertical }: { direction: string, cars: number, isVertical: boolean }) => {
    const signal = getSignal(direction);
    const isGreen = signal?.phase === "GREEN";

    return (
      <div className={cn(
        "relative flex items-center justify-center bg-[#1a2235] border-border z-10",
        isVertical ? "w-32 h-full border-l border-r" : "w-full h-32 border-t border-b",
        direction === "North" && "rounded-t-2xl",
        direction === "South" && "rounded-b-2xl",
        direction === "East" && "rounded-r-2xl",
        direction === "West" && "rounded-l-2xl"
      )}>
        {/* Road markings */}
        <div className={cn(
          "absolute pointer-events-none",
          isVertical ? "w-[2px] h-full dash-line-v left-1/2 -translate-x-1/2" : "h-[2px] w-full dash-line-h top-1/2 -translate-y-1/2"
        )} />

        {/* Traffic Light */}
        <div className={cn(
          "absolute flex gap-1 p-1 bg-black/80 rounded-full border border-white/10 z-20",
          direction === "North" && "bottom-2 right-2 flex-col",
          direction === "South" && "top-2 left-2 flex-col",
          direction === "East" && "bottom-2 left-2",
          direction === "West" && "top-2 right-2"
        )}>
          <div className={cn("w-3 h-3 rounded-full transition-all duration-300", isGreen ? "bg-success glow-box-success" : "bg-white/10")} />
          <div className={cn("w-3 h-3 rounded-full transition-all duration-300", !isGreen ? "bg-destructive glow-box-destructive" : "bg-white/10")} />
        </div>

        {/* Cars waiting badge */}
        <div className={cn(
          "absolute flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-md border border-white/10 shadow-xl",
          direction === "North" && "top-4 left-1/2 -translate-x-1/2",
          direction === "South" && "bottom-4 left-1/2 -translate-x-1/2",
          direction === "East" && "right-4 top-1/2 -translate-y-1/2",
          direction === "West" && "left-4 top-1/2 -translate-y-1/2"
        )}>
          <Car className="w-4 h-4 text-muted-foreground" />
          <span className="font-mono font-bold text-foreground">
            <AnimatedNumber value={cars} />
          </span>
        </div>

        {/* Direction Label */}
        <div className={cn(
          "absolute text-xs font-bold uppercase tracking-widest text-muted-foreground/50",
          direction === "North" && "top-2 right-[-2.5rem]",
          direction === "South" && "bottom-2 right-[-2.5rem]",
          direction === "East" && "bottom-[-1.5rem] right-4",
          direction === "West" && "bottom-[-1.5rem] left-4"
        )}>
          {direction}
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full aspect-square max-w-[600px] mx-auto glass-panel rounded-2xl p-6 md:p-12 overflow-hidden flex items-center justify-center">
      
      {/* Compass rose decorative */}
      <div className="absolute top-4 left-4 opacity-20 pointer-events-none flex items-center gap-2">
        <Navigation className="w-6 h-6 -rotate-45" />
        <span className="font-display font-bold tracking-widest">N</span>
      </div>

      <div className="relative w-full h-full grid grid-cols-[1fr_128px_1fr] grid-rows-[1fr_128px_1fr] gap-0">
        
        {/* Top Row */}
        <div className="bg-transparent" />
        <RoadSegment direction="North" cars={state.carsWaiting.North} isVertical={true} />
        <div className="bg-transparent" />

        {/* Middle Row */}
        <RoadSegment direction="West" cars={state.carsWaiting.West} isVertical={false} />
        <div className="relative bg-[#111726] border border-white/5 z-0">
          {/* Intersection Center decoration */}
          <div className="absolute inset-2 border border-white/10 rounded-sm" />
          <div className="absolute inset-0 bg-primary/5 opacity-50" />
        </div>
        <RoadSegment direction="East" cars={state.carsWaiting.East} isVertical={false} />

        {/* Bottom Row */}
        <div className="bg-transparent" />
        <RoadSegment direction="South" cars={state.carsWaiting.South} isVertical={true} />
        <div className="bg-transparent" />

      </div>
    </div>
  );
}
