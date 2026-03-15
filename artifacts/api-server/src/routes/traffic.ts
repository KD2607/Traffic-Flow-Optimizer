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
}

let cycleNumber = 0;

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateTrafficMatrix(): TrafficMatrix {
  const matrix = {} as TrafficMatrix;
  for (const src of ROADS) {
    matrix[src] = {} as RoadFlows;
    for (const dst of ROADS) {
      if (src === dst) {
        matrix[src][dst] = 0;
      } else {
        matrix[src][dst] = randomInt(0, 25);
      }
    }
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
  const MAX_GREEN_CAPACITY = 30;
  const carsAllowed = {} as RoadFlows;
  let totalThroughput = 0;

  for (const road of ROADS) {
    carsAllowed[road] = Math.min(carsWaiting[road], MAX_GREEN_CAPACITY);
    totalThroughput += carsAllowed[road];
  }

  return {
    status: "optimal",
    totalThroughput,
    carsAllowed,
  };
}

function computeSignalTimings(carsAllowed: RoadFlows, totalThroughput: number): SignalTiming[] {
  const TOTAL_CYCLE = 120;
  const MIN_GREEN = 10;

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
    };
  });
}

function buildTrafficState(): TrafficState {
  cycleNumber++;
  const matrix = generateTrafficMatrix();
  const carsWaiting = computeCarsWaiting(matrix);
  const constraints = generateConstraints(matrix, carsWaiting);
  const optimization = solveLP(carsWaiting);
  const signalTimings = computeSignalTimings(optimization.carsAllowed, optimization.totalThroughput);

  return {
    timestamp: new Date().toISOString(),
    matrix,
    carsWaiting,
    constraints,
    optimization,
    signalTimings,
    cycleNumber,
  };
}

let currentState: TrafficState = buildTrafficState();

setInterval(() => {
  currentState = buildTrafficState();
}, 3000);

router.get("/state", (_req: Request, res: Response) => {
  res.json(currentState);
});

router.post("/update", (_req: Request, res: Response) => {
  currentState = buildTrafficState();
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
