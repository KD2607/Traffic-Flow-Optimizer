import { useState } from "react";
import { format } from "date-fns";
import { Cpu, RefreshCcw, Wifi, WifiOff, Car, Send, RotateCcw, Sliders } from "lucide-react";
import { useLiveTraffic } from "@/hooks/use-traffic";
import { IntersectionVisualizer } from "@/components/IntersectionVisualizer";
import { TrafficMatrix } from "@/components/TrafficMatrix";
import { ConstraintEquations } from "@/components/ConstraintEquations";
import { OptimizationStats } from "@/components/OptimizationStats";
import { SignalCards } from "@/components/SignalCards";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const ROADS = ["North", "South", "East", "West"] as const;

export default function Dashboard() {
  const { data, isLoading, isUpdating, isSseConnected, error, triggerUpdate, submitManualInput, resumeAuto } = useLiveTraffic();
  const [manualCars, setManualCars] = useState({ North: "", South: "", East: "", West: "" });
  const [showManual, setShowManual] = useState(false);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitManualInput({
      North: Math.max(0, Number(manualCars.North) || 0),
      South: Math.max(0, Number(manualCars.South) || 0),
      East: Math.max(0, Number(manualCars.East) || 0),
      West: Math.max(0, Number(manualCars.West) || 0),
    });
  };

  const handleResumeAuto = async () => {
    await resumeAuto();
    setManualCars({ North: "", South: "", East: "", West: "" });
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel p-8 rounded-2xl max-w-md text-center">
          <WifiOff className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Connection Lost</h2>
          <p className="text-muted-foreground mb-6">Failed to connect to the traffic simulation server.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 pt-6 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto space-y-6">

      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Cpu className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-3xl font-display font-extrabold tracking-tight">
              Traffic LP <span className="text-primary">Optimizer</span>
            </h1>
          </div>
          <p className="text-muted-foreground flex items-center gap-2">
            Real-time linear programming signal management
            {isSseConnected ? (
              <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <Wifi className="w-3 h-3" /> Live
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">
                <WifiOff className="w-3 h-3" /> Offline
              </span>
            )}
            {data?.isManual && (
              <span className="flex items-center gap-1 text-xs text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                <Sliders className="w-3 h-3" /> Manual Mode
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Cycle</div>
            <div className="font-mono text-xl font-bold text-foreground">
              #{data?.cycleNumber.toString().padStart(4, "0") || "0000"}
            </div>
          </div>

          <button
            onClick={() => setShowManual(v => !v)}
            className={cn(
              "px-4 py-2.5 rounded-xl font-semibold border transition-all duration-200 flex items-center gap-2 text-sm",
              showManual
                ? "bg-amber-500/20 border-amber-400/40 text-amber-300"
                : "bg-white/5 border-white/10 text-foreground hover:bg-white/10"
            )}
          >
            <Sliders className="w-4 h-4" />
            Manual Input
          </button>

          {data?.isManual && (
            <button
              onClick={handleResumeAuto}
              disabled={isUpdating}
              className="px-4 py-2.5 rounded-xl font-semibold bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 disabled:opacity-50 transition-all duration-200 flex items-center gap-2 text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Auto Mode
            </button>
          )}

          <button
            onClick={triggerUpdate}
            disabled={isUpdating || isLoading}
            className="px-4 py-2.5 rounded-xl font-semibold bg-white/5 border border-white/10 text-foreground hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 text-sm"
          >
            <RefreshCcw className={cn("w-4 h-4", isUpdating && "animate-spin text-primary")} />
            {isUpdating ? "Solving..." : "Random Update"}
          </button>
        </div>
      </header>

      {/* Manual Input Panel */}
      {showManual && (
        <div className="glass-panel rounded-2xl p-6 border border-amber-400/20 bg-amber-950/10">
          <div className="flex items-center gap-2 mb-4">
            <Car className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-display font-semibold text-amber-300">Enter Cars Waiting at Each Road</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Type how many cars are waiting at each road. The AI will solve for the best signal timing to clear them with minimal waiting.
          </p>
          <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
              {ROADS.map((road) => (
                <div key={road} className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {road}
                  </label>
                  <div className="relative">
                    <Car className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="number"
                      min="0"
                      max="200"
                      placeholder="0"
                      value={manualCars[road]}
                      onChange={(e) => setManualCars(prev => ({ ...prev, [road]: e.target.value }))}
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white/5 border border-white/15 text-foreground font-mono font-bold text-center text-lg placeholder:text-muted-foreground/40 focus:outline-none focus:border-amber-400/50 focus:ring-1 focus:ring-amber-400/30 transition-all"
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="submit"
              disabled={isUpdating}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold bg-amber-500 text-black hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {isUpdating ? "Solving LP..." : "Optimize Signals"}
            </button>
          </form>
        </div>
      )}

      {isLoading || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left: Visualizer & Matrix */}
          <div className="lg:col-span-5 space-y-6">
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">Intersection State</h2>
              <IntersectionVisualizer state={data} />
            </section>

            <section className="glass-panel p-5 rounded-2xl">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Flow Matrix</h2>
                <div className="text-xs text-muted-foreground">Source → Dest</div>
              </div>
              <TrafficMatrix matrix={data.matrix} />
            </section>
          </div>

          {/* Right: Signal cards + stats + constraints */}
          <div className="lg:col-span-7 space-y-6">

            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">Active Signal Phases</h2>
              <SignalCards timings={data.signalTimings} />
            </section>

            <section>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">Optimization Performance</h2>
              <OptimizationStats opt={data.optimization} />
            </section>

            <section>
              <div className="flex justify-between items-end mb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Generated LP Constraints</h2>
                <div className="text-xs text-muted-foreground font-mono">
                  {format(new Date(data.timestamp), "HH:mm:ss.SSS")}
                </div>
              </div>
              <ConstraintEquations constraints={data.constraints} />
            </section>

          </div>
        </div>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
      <div className="lg:col-span-5 space-y-6">
        <Skeleton className="w-full h-80 rounded-2xl bg-white/5" />
        <Skeleton className="w-full h-64 rounded-2xl bg-white/5" />
      </div>
      <div className="lg:col-span-7 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-44 rounded-2xl bg-white/5" />)}
        </div>
        <Skeleton className="h-32 rounded-2xl bg-white/5" />
        <Skeleton className="h-48 rounded-2xl bg-white/5" />
      </div>
    </div>
  );
}
