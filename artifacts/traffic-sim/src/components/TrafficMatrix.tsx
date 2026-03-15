import { type TrafficMatrix as TMatrix } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "./AnimatedNumber";

interface Props {
  matrix: TMatrix;
}

export function TrafficMatrix({ matrix }: Props) {
  const directions = ["North", "South", "East", "West"] as const;
  
  // Find max value for heatmap intensity calculation
  let maxVal = 1;
  directions.forEach(src => {
    directions.forEach(dst => {
      if (matrix[src][dst] > maxVal) maxVal = matrix[src][dst];
    });
  });

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="p-3 text-left font-medium text-muted-foreground bg-secondary/50 border-b border-r border-white/5 rounded-tl-xl">
              Source \ Dest
            </th>
            {directions.map((dir, i) => (
              <th key={dir} className={cn(
                "p-3 text-center font-semibold text-foreground bg-secondary/50 border-b border-white/5",
                i === directions.length - 1 && "rounded-tr-xl"
              )}>
                {dir}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {directions.map((src, i) => (
            <tr key={src}>
              <td className={cn(
                "p-3 font-semibold text-foreground bg-secondary/30 border-r border-b border-white/5",
                i === directions.length - 1 && "border-b-0 rounded-bl-xl"
              )}>
                {src}
              </td>
              {directions.map((dst) => {
                const val = matrix[src][dst];
                const intensity = maxVal > 0 ? (val / maxVal) * 0.4 : 0; // max 40% opacity for color
                
                return (
                  <td 
                    key={`${src}-${dst}`} 
                    className="p-3 text-center border-b border-white/5 relative overflow-hidden transition-colors duration-500"
                    style={{
                      backgroundColor: src === dst 
                        ? 'transparent' 
                        : `hsl(var(--primary) / ${intensity})`
                    }}
                  >
                    {src === dst ? (
                      <span className="text-muted-foreground/30">-</span>
                    ) : (
                      <span className={cn(
                        "font-mono font-medium z-10 relative",
                        val > 0 ? "text-primary-foreground" : "text-muted-foreground/50"
                      )}>
                        <AnimatedNumber value={val} />
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
