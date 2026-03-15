import { format } from "date-fns";
import { Cpu, RefreshCcw, Wifi, WifiOff } from "lucide-react";
import { useLiveTraffic } from "@/hooks/use-traffic";
import { IntersectionVisualizer } from "@/components/IntersectionVisualizer";
import { TrafficMatrix } from "@/components/TrafficMatrix";
import { ConstraintEquations } from "@/components/ConstraintEquations";
import { OptimizationStats } from "@/components/OptimizationStats";
import { SignalCards } from "@/components/SignalCards";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data, isLoading, isUpdating, isSseConnected, error, triggerUpdate } = useLiveTraffic();

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel p-8 rounded-2xl max-w-md text-center">
          <WifiOff className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Connection Lost</h2>
          <p className="text-muted-foreground mb-6">Failed to connect to the traffic simulation server. Ensure the backend is running.</p>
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
    <div className="min-h-screen pb-20 pt-6 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto space-y-8">
      
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Cpu className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-3xl font-display font-extrabold tracking-tight">Traffic LP <span className="text-primary glow-text-primary">Optimizer</span></h1>
          </div>
          <p className="text-muted-foreground flex items-center gap-2">
            Real-time linear programming signal management
            {isSseConnected ? (
              <span className="flex items-center gap-1 text-xs text-success bg-success/10 px-2 py-0.5 rounded-full">
                <Wifi className="w-3 h-3" /> Live
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">
                <WifiOff className="w-3 h-3" /> Offline
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Cycle Count</div>
            <div className="font-mono text-xl font-bold text-foreground">
              #{data?.cycleNumber.toString().padStart(4, '0') || '0000'}
            </div>
          </div>
          
          <button
            onClick={triggerUpdate}
            disabled={isUpdating || isLoading}
            className="group relative px-5 py-2.5 rounded-xl font-semibold bg-white/5 border border-white/10 text-foreground hover:bg-white/10 hover:border-white/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 overflow-hidden"
          >
            <div className="flex items-center gap-2 relative z-10">
              <RefreshCcw className={`w-4 h-4 ${isUpdating ? 'animate-spin text-primary' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
              {isUpdating ? "Solving LP..." : "Force Update"}
            </div>
            {/* Hover gradient effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/10 to-primary/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
          </button>
        </div>
      </header>

      {isLoading || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Visualizer & matrix */}
          <div className="lg:col-span-5 space-y-8">
            <section>
              <h2 className="text-lg font-display font-semibold mb-4 text-foreground/80">Intersection State</h2>
              <IntersectionVisualizer state={data} />
            </section>

            <section className="glass-panel p-6 rounded-2xl">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-display font-semibold text-foreground/80">Demand Matrix</h2>
                <div className="text-xs text-muted-foreground">Source → Dest</div>
              </div>
              <TrafficMatrix matrix={data.matrix} />
            </section>
          </div>

          {/* Right Column: Data & Logs */}
          <div className="lg:col-span-7 space-y-8">
            
            <section>
              <h2 className="text-lg font-display font-semibold mb-4 text-foreground/80">Active Signal Phases</h2>
              <SignalCards timings={data.signalTimings} />
            </section>

            <section>
              <h2 className="text-lg font-display font-semibold mb-4 text-foreground/80">Optimization Performance</h2>
              <OptimizationStats opt={data.optimization} />
            </section>

            <section>
              <div className="flex justify-between items-end mb-4">
                <h2 className="text-lg font-display font-semibold text-foreground/80">Generated Constraints</h2>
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
      <div className="lg:col-span-5 space-y-8">
        <Skeleton className="w-full aspect-square rounded-2xl bg-white/5" />
        <Skeleton className="w-full h-64 rounded-2xl bg-white/5" />
      </div>
      <div className="lg:col-span-7 space-y-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 rounded-2xl bg-white/5" />)}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Skeleton className="h-32 rounded-2xl bg-white/5" />
          <Skeleton className="h-32 rounded-2xl bg-white/5" />
        </div>
        <Skeleton className="w-full h-64 rounded-2xl bg-white/5" />
      </div>
    </div>
  );
}
