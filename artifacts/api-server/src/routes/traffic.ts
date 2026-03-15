import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

const ROADS = ["North", "South", "East", "West"] as const;
type Road = (typeof ROADS)[number];

type RoadFlows = Record<Road, number>;
type TrafficMatrix = Record<Road, RoadFlows>;

interface Constraint {
  road: Road;
  equation: string;
  waiting: number;
  description: string;
}

interface SignalTiming {
  road: Road;
  greenTime: number;
  carsAllowed: number;
  phase: string;
  waitWarning: boolean;
}

interface OptimizationResult {
  status: string;
  totalThroughput: number;
  carsAllowed: RoadFlows;
}

interface TrafficState {
  timestamp: string;
  matrix: TrafficMatrix;
  carsWaiting: RoadFlows;
  constraints: Constraint[];
  optimization: OptimizationResult;
  signalTimings: SignalTiming[];
  cycleNumber: number;
  isManual: boolean;
}

let cycleNumber = 0;

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateTrafficMatrix(customWaiting?: RoadFlows): TrafficMatrix {
  const matrix = {} as TrafficMatrix;
  for (const src of ROADS) {
    matrix[src] = {} as RoadFlows;
    const total = customWaiting ? customWaiting[src] : null;
    let remaining = total ?? 0;
    const dests = ROADS.filter(r => r !== src);
    for (let i = 0; i < dests.length; i++) {
      const dst = dests[i];
      if (total !== null) {
        if (i === dests.length - 1) {
          matrix[src][dst] = Math.max(0, remaining);
        } else {
          const share = Math.floor(Math.random() * (remaining + 1));
          matrix[src][dst] = share;
          remaining -= share;
        }
      } else {
        matrix[src][dst] = randomInt(0, 25);
      }
    }
    matrix[src][src] = 0;
  }
  return matrix;
}

function computeCarsWaiting(matrix: TrafficMatrix): RoadFlows {
  const waiting = {} as RoadFlows;
  for (const src of ROADS) {
    waiting[src] = ROADS.reduce((sum, dst) => sum + matrix[src][dst], 0);
  }
  return waiting;
}

function generateConstraints(matrix: TrafficMatrix, carsWaiting: RoadFlows): Constraint[] {
  return ROADS.map((road) => {
    const terms = ROADS.filter((dst) => dst !== road)
      .map((dst) => `x_${road[0]}${dst[0]}`)
      .join(" + ");
    const equation = `${terms} ≤ ${carsWaiting[road]}`;
    const flows = ROADS.filter((dst) => dst !== road)
      .map((dst) => `${road}→${dst}: ${matrix[road][dst]}`)
      .join(", ");
    return {
      road,
      equation,
      waiting: carsWaiting[road],
      description: `Cars leaving ${road} (${flows}) cannot exceed ${carsWaiting[road]} waiting`,
    };
  });
}

function solveLP(carsWaiting: RoadFlows): OptimizationResult {
  // LP: maximize total throughput
  // Constraint per road: x_road ≤ carsWaiting[road]
  // Fairness constraint: every road with cars gets at least MIN_GUARANTEED through
  const MAX_PER_PHASE = 30;
  const MIN_GUARANTEED = 5;

  const carsAllowed = {} as RoadFlows;
  let totalThroughput = 0;

  for (const road of ROADS) {
    const waiting = carsWaiting[road];
    if (waiting === 0) {
      carsAllowed[road] = 0;
    } else {
      // Guarantee at least MIN_GUARANTEED, up to MAX_PER_PHASE, capped by waiting
      const allowed = Math.min(waiting, Math.max(MIN_GUARANTEED, Math.min(waiting, MAX_PER_PHASE)));
      carsAllowed[road] = allowed;
      totalThroughput += allowed;
    }
  }

  return {
    status: "optimal",
    totalThroughput,
    carsAllowed,
  };
}

function computeSignalTimings(carsAllowed: RoadFlows, carsWaiting: RoadFlows, totalThroughput: number): SignalTiming[] {
  const TOTAL_CYCLE = 120;
  const MIN_GREEN = 10;
  const HIGH_WAIT_THRESHOLD = 40;

  return ROADS.map((road) => {
    let greenTime: number;
    if (totalThroughput === 0) {
      greenTime = TOTAL_CYCLE / ROADS.length;
    } else {
      greenTime = Math.max(
        MIN_GREEN,
        Math.round((carsAllowed[road] / totalThroughput) * TOTAL_CYCLE)
      );
    }
    return {
      road,
      greenTime,
      carsAllowed: carsAllowed[road],
      phase: carsAllowed[road] > 0 ? "GREEN" : "RED",
      waitWarning: carsWaiting[road] > HIGH_WAIT_THRESHOLD,
    };
  });
}

function buildTrafficState(customWaiting?: RoadFlows, isManual = false): TrafficState {
  cycleNumber++;
  const matrix = generateTrafficMatrix(customWaiting);
  const carsWaiting = computeCarsWaiting(matrix);
  const constraints = generateConstraints(matrix, carsWaiting);
  const optimization = solveLP(carsWaiting);
  const signalTimings = computeSignalTimings(optimization.carsAllowed, carsWaiting, optimization.totalThroughput);

  return {
    timestamp: new Date().toISOString(),
    matrix,
    carsWaiting,
    constraints,
    optimization,
    signalTimings,
    cycleNumber,
    isManual,
  };
}

let currentState: TrafficState = buildTrafficState();

const autoUpdateInterval = setInterval(() => {
  if (!currentState.isManual) {
    currentState = buildTrafficState();
  }
}, 3000);

// Keep Node alive
autoUpdateInterval.unref?.();

router.get("/state", (_req: Request, res: Response) => {
  res.json(currentState);
});

router.post("/update", (_req: Request, res: Response) => {
  currentState = buildTrafficState(undefined, false);
  res.json(currentState);
});

router.post("/manual", (req: Request, res: Response) => {
  const { North, South, East, West } = req.body as Partial<RoadFlows>;
  const custom: RoadFlows = {
    North: Math.max(0, Number(North) || 0),
    South: Math.max(0, Number(South) || 0),
    East: Math.max(0, Number(East) || 0),
    West: Math.max(0, Number(West) || 0),
  };
  currentState = buildTrafficState(custom, true);
  res.json(currentState);
});

router.post("/resume-auto", (_req: Request, res: Response) => {
  currentState = buildTrafficState(undefined, false);
  res.json(currentState);
});

const sseClients = new Set<Response>();

router.get("/stream", (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.flushHeaders();

  const sendState = () => {
    res.write(`data: ${JSON.stringify(currentState)}\n\n`);
  };

  sendState();
  const interval = setInterval(sendState, 3000);
  sseClients.add(res);

  req.on("close", () => {
    clearInterval(interval);
    sseClients.delete(res);
  });
});

export default router;
