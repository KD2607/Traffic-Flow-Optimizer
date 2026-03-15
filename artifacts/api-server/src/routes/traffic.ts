import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

const ROADS = ["North", "South", "East", "West"] as const;
type Road = (typeof ROADS)[number];

// Real traffic signal phases: only one pair is green at a time
// Phase A: North + South GREEN (East + West RED)
// Phase B: East + West GREEN (North + South RED)
type Phase = "A" | "B"; // A = NS green, B = EW green
const PHASE_A_ROADS: Road[] = ["North", "South"];
const PHASE_B_ROADS: Road[] = ["East", "West"];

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
  phase: "GREEN" | "RED";
  waitWarning: boolean;
  carsWaiting: number;
}

interface OptimizationResult {
  status: string;
  totalThroughput: number;
  carsAllowed: Record<Road, number>;
  phaseName: string;
  phaseTimeRemaining: number;
  nsDuration: number;
  ewDuration: number;
}

interface TrafficMatrix {
  North: Record<Road, number>;
  South: Record<Road, number>;
  East: Record<Road, number>;
  West: Record<Road, number>;
}

interface TrafficState {
  timestamp: string;
  matrix: TrafficMatrix;
  carsWaiting: Record<Road, number>;
  constraints: Constraint[];
  optimization: OptimizationResult;
  signalTimings: SignalTiming[];
  cycleNumber: number;
  isManual: boolean;
}

// ─── Simulation State ───────────────────────────────────────────────────────
const DEPARTURE_RATE = 4;        // cars cleared per second when GREEN
const ARRIVAL_RATE_MAX = 3;      // max cars arriving per road per second
const MIN_PHASE_DURATION = 10;   // minimum seconds per phase
const MAX_PHASE_DURATION = 45;   // max seconds per phase
const CYCLE_DURATION = 60;       // total cycle: NS + EW = 60s
const HIGH_WAIT_THRESHOLD = 40;

let carsWaiting: Record<Road, number> = { North: 20, South: 15, East: 18, West: 12 };
let arrivalRates: Record<Road, number> = { North: 2, South: 1.5, East: 1.8, West: 1.2 };
let currentPhase: Phase = "A";
let phaseTimeRemaining: number = 30; // seconds left in current phase
let nsDuration = 30;
let ewDuration = 30;
let cycleNumber = 0;
let isManual = false;
let manualPending = false;

// Live traffic matrix — rebuilt every tick, used for matrix-based priority decisions
let liveMatrix: TrafficMatrix = {
  North: { North: 0, South: 0, East: 0, West: 0 },
  South: { North: 0, South: 0, East: 0, West: 0 },
  East:  { North: 0, South: 0, East: 0, West: 0 },
  West:  { North: 0, South: 0, East: 0, West: 0 },
};

// Sum all outgoing demand for a set of roads from the matrix
function matrixDemand(roads: Road[]): number {
  return roads.reduce((total, src) => {
    return total + (Object.values(liveMatrix[src]) as number[]).reduce((s, v) => s + v, 0);
  }, 0);
}

// MATRIX_PRIORITY_RATIO: red side must have this many times more matrix demand
// than the green side to trigger a mid-phase preempt (no warning badge required)
const MATRIX_PRIORITY_RATIO = 1.5;

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

// LP: Squared-weight priority + emergency override for warning-level queues
function solveLP(): { nsDur: number; ewDur: number } {
  const qNS = carsWaiting.North + carsWaiting.South;
  const qEW = carsWaiting.East + carsWaiting.West;

  if (qNS === 0 && qEW === 0) {
    return { nsDur: CYCLE_DURATION / 2, ewDur: CYCLE_DURATION / 2 };
  }

  const nsWarning = carsWaiting.North > HIGH_WAIT_THRESHOLD || carsWaiting.South > HIGH_WAIT_THRESHOLD;
  const ewWarning = carsWaiting.East > HIGH_WAIT_THRESHOLD || carsWaiting.West > HIGH_WAIT_THRESHOLD;

  // Emergency override: if one side is in warning and the other is not,
  // give the warned side maximum green time immediately
  if (nsWarning && !ewWarning) {
    return { nsDur: MAX_PHASE_DURATION, ewDur: MIN_PHASE_DURATION };
  }
  if (ewWarning && !nsWarning) {
    return { nsDur: MIN_PHASE_DURATION, ewDur: MAX_PHASE_DURATION };
  }

  // Both in warning or neither: use squared weighting to still favour the heavier side
  const wNS = qNS * qNS;
  const wEW = qEW * qEW;
  const wTotal = wNS + wEW;

  const rawNS = (wNS / wTotal) * CYCLE_DURATION;
  const nsDur = Math.max(MIN_PHASE_DURATION, Math.min(MAX_PHASE_DURATION, Math.round(rawNS)));
  const ewDur = Math.max(MIN_PHASE_DURATION, Math.min(MAX_PHASE_DURATION, CYCLE_DURATION - nsDur));
  return { nsDur, ewDur };
}

function generateConstraints(): Constraint[] {
  return ROADS.map((road) => {
    const greenRoads = currentPhase === "A" ? PHASE_A_ROADS : PHASE_B_ROADS;
    const isGreen = greenRoads.includes(road);
    const phaseDur = currentPhase === "A" ? nsDuration : ewDuration;
    const maxClear = isGreen ? Math.min(carsWaiting[road], DEPARTURE_RATE * phaseDur) : 0;
    const equation = isGreen
      ? `x_${road[0]} ≤ min(${carsWaiting[road]}, ${DEPARTURE_RATE}×${phaseDur}s) = ${Math.round(maxClear)}`
      : `x_${road[0]} = 0  [RED — waiting: ${carsWaiting[road]}]`;
    return {
      road,
      equation,
      waiting: Math.round(carsWaiting[road]),
      description: isGreen
        ? `${road} is GREEN: up to ${Math.round(maxClear)} cars can pass in ${phaseDur}s`
        : `${road} is RED: ${Math.round(carsWaiting[road])} cars accumulating`,
    };
  });
}

function buildMatrix(): TrafficMatrix {
  const m: TrafficMatrix = {
    North: { North: 0, South: 0, East: 0, West: 0 },
    South: { North: 0, South: 0, East: 0, West: 0 },
    East:  { North: 0, South: 0, East: 0, West: 0 },
    West:  { North: 0, South: 0, East: 0, West: 0 },
  };
  for (const src of ROADS) {
    const total = Math.round(carsWaiting[src]);
    const dests = ROADS.filter(r => r !== src);
    let remaining = total;
    for (let i = 0; i < dests.length; i++) {
      if (i === dests.length - 1) {
        m[src][dests[i]] = Math.max(0, remaining);
      } else {
        const share = Math.floor(Math.random() * (remaining / (dests.length - i) * 2));
        const capped = Math.min(share, remaining);
        m[src][dests[i]] = capped;
        remaining -= capped;
      }
    }
  }
  // Keep liveMatrix in sync so the simulation tick can read it for priority decisions
  liveMatrix = m;
  return m;
}

function getTrafficState(): TrafficState {
  const greenRoads = currentPhase === "A" ? PHASE_A_ROADS : PHASE_B_ROADS;
  const phaseDur = currentPhase === "A" ? nsDuration : ewDuration;

  const carsAllowed: Record<Road, number> = { North: 0, South: 0, East: 0, West: 0 };
  let totalThroughput = 0;
  for (const road of ROADS) {
    if (greenRoads.includes(road)) {
      const cleared = Math.min(carsWaiting[road], DEPARTURE_RATE * phaseDur);
      carsAllowed[road] = Math.round(cleared);
      totalThroughput += Math.round(cleared);
    }
  }

  const signalTimings: SignalTiming[] = ROADS.map(road => ({
    road,
    greenTime: greenRoads.includes(road) ? phaseDur : 0,
    carsAllowed: carsAllowed[road],
    phase: greenRoads.includes(road) ? "GREEN" : "RED",
    waitWarning: carsWaiting[road] > HIGH_WAIT_THRESHOLD,
    carsWaiting: Math.round(carsWaiting[road]),
  }));

  const phaseName = currentPhase === "A"
    ? `Phase A — N+S Green (${Math.round(phaseTimeRemaining)}s left)`
    : `Phase B — E+W Green (${Math.round(phaseTimeRemaining)}s left)`;

  return {
    timestamp: new Date().toISOString(),
    matrix: buildMatrix(),
    carsWaiting: {
      North: Math.round(carsWaiting.North),
      South: Math.round(carsWaiting.South),
      East: Math.round(carsWaiting.East),
      West: Math.round(carsWaiting.West),
    },
    constraints: generateConstraints(),
    optimization: {
      status: "optimal",
      totalThroughput,
      carsAllowed,
      phaseName,
      phaseTimeRemaining: Math.round(phaseTimeRemaining),
      nsDuration,
      ewDuration,
    },
    signalTimings,
    cycleNumber,
    isManual,
  };
}

// ─── Simulation Tick (runs every 1 second) ──────────────────────────────────
function simulationTick() {
  const greenRoads = currentPhase === "A" ? PHASE_A_ROADS : PHASE_B_ROADS;
  const redRoads = currentPhase === "A" ? PHASE_B_ROADS : PHASE_A_ROADS;

  // Refresh liveMatrix from current queue sizes so priority checks are current
  buildMatrix();

  // Cars depart from GREEN roads
  for (const road of greenRoads) {
    const departed = Math.min(carsWaiting[road], DEPARTURE_RATE);
    carsWaiting[road] = Math.max(0, carsWaiting[road] - departed);
  }

  // Cars always arrive at RED roads — they queue up regardless of signal state.
  // Green roads also get arrivals in auto mode (realistic cross-traffic).
  const MIN_RED_ARRIVAL = 0.8; // guaranteed minimum cars/s joining a red queue
  for (const road of redRoads) {
    // Guaranteed floor + random top-up so the queue visibly grows every tick
    const arrivals = MIN_RED_ARRIVAL + Math.random() * arrivalRates[road];
    carsWaiting[road] = Math.min(200, carsWaiting[road] + arrivals);
  }

  if (!isManual || manualPending) {
    // Green roads also get arrivals in auto mode
    for (const road of greenRoads) {
      const arrivals = Math.random() * arrivalRates[road];
      carsWaiting[road] = Math.min(200, carsWaiting[road] + arrivals);
    }
    manualPending = false;
  }

  // Countdown phase timer
  phaseTimeRemaining -= 1;

  // ── Emergency preempt ───────────────────────────────────────────────────────
  const currentPhaseDur = currentPhase === "A" ? nsDuration : ewDuration;
  const timeServed = currentPhaseDur - phaseTimeRemaining;

  if (timeServed >= MIN_PHASE_DURATION && phaseTimeRemaining > 0) {
    // Case 1: RED side has a warning-level queue — rescue it immediately
    const redRoadWarning = redRoads.some(r => carsWaiting[r] > HIGH_WAIT_THRESHOLD);

    // Case 2: GREEN roads are all empty — no point holding green, switch now
    const greenIsEmpty = greenRoads.every(r => carsWaiting[r] <= 0);

    // Case 3: Matrix-based demand imbalance — red side has significantly more
    // outgoing demand than the green side (even without a warning badge).
    // Uses the live traffic flow matrix as the source of truth.
    const redDemand = matrixDemand(redRoads);
    const greenDemand = matrixDemand(greenRoads);
    const matrixImbalance = greenDemand === 0
      ? redDemand > 0
      : redDemand > greenDemand * MATRIX_PRIORITY_RATIO;

    if (redRoadWarning || greenIsEmpty || matrixImbalance) {
      phaseTimeRemaining = 0; // force immediate phase switch below
    }
  }

  // Switch phase when timer expires (or was forced to 0 by preempt above)
  if (phaseTimeRemaining <= 0) {
    // Re-solve LP for next cycle (uses emergency override if warning active)
    const { nsDur, ewDur } = solveLP();
    nsDuration = nsDur;
    ewDuration = ewDur;

    // Switch to next phase
    currentPhase = currentPhase === "A" ? "B" : "A";
    phaseTimeRemaining = currentPhase === "A" ? nsDuration : ewDuration;
    cycleNumber++;

    // Randomize arrival rates slightly each cycle (unless manual)
    if (!isManual) {
      for (const road of ROADS) {
        arrivalRates[road] = randomBetween(0.5, ARRIVAL_RATE_MAX);
      }
    }
  }
}

// Start simulation loop at 1s intervals
setInterval(simulationTick, 1000);

// ─── Routes ─────────────────────────────────────────────────────────────────

router.get("/state", (_req: Request, res: Response) => {
  res.json(getTrafficState());
});

router.post("/update", (_req: Request, res: Response) => {
  // Randomize arrival rates to shake things up
  for (const road of ROADS) {
    arrivalRates[road] = randomBetween(1, ARRIVAL_RATE_MAX);
    carsWaiting[road] = Math.floor(randomBetween(5, 40));
  }
  isManual = false;
  cycleNumber++;
  res.json(getTrafficState());
});

router.post("/manual", (req: Request, res: Response) => {
  const body = req.body as Partial<Record<Road, number>>;
  for (const road of ROADS) {
    const val = Number(body[road]);
    if (!isNaN(val) && val >= 0) {
      carsWaiting[road] = val;
    }
  }
  // Zero arrival rates in manual mode — only departures happen
  for (const road of ROADS) {
    arrivalRates[road] = 0;
  }
  // Re-solve LP immediately with new queues
  const { nsDur, ewDur } = solveLP();
  nsDuration = nsDur;
  ewDuration = ewDur;
  phaseTimeRemaining = currentPhase === "A" ? nsDuration : ewDuration;
  isManual = true;
  manualPending = true;
  cycleNumber++;
  res.json(getTrafficState());
});

router.post("/resume-auto", (_req: Request, res: Response) => {
  isManual = false;
  for (const road of ROADS) {
    arrivalRates[road] = randomBetween(1, ARRIVAL_RATE_MAX);
  }
  cycleNumber++;
  res.json(getTrafficState());
});

// ─── SSE Stream ─────────────────────────────────────────────────────────────
router.get("/stream", (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = () => {
    res.write(`data: ${JSON.stringify(getTrafficState())}\n\n`);
  };

  send();
  const interval = setInterval(send, 1000); // update every second

  req.on("close", () => clearInterval(interval));
});

export default router;
