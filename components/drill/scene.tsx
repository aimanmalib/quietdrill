// The world of Quiet Drill: one long side view of a school, classroom → hallway → door → outside (DESIGN.md).
// Every dial shows here at once, also with the sound off: rings around the alarm box (Sound), a shaded part of the
// clock (Surprise), people in the hallway (Crowd). Nothing flashes and nothing moves unless the student changed something.
import type { ReactNode } from "react";
import dialData from "@/data/dials.json";
import type { Dials } from "@/lib/drill/types.ts";

export const VIEW = { width: 1600, height: 360, floor: 300 };
/** What a camera shows, in scene units: the whole strip, or the part where all three dials are visible on a phone. */
export const CAMERAS = { whole: [0, VIEW.width], start: [280, 1158] } as const;

const CLOCK = { x: 420, y: 60, r: 30 };
const ALARM = { x: 500, y: 70 };
const HALL = { from: 590, to: 1030 };
const RING = { first: 25, step: 7 };
const FRONT_ROW = 22;
const byId = (id: string) => dialData.dials.find((d) => d.id === id)!.levels as Record<string, unknown>[];
const clockDegs = byId("surprise").map((l) => Number(l.clockDeg));
const crowdPeople = byId("crowd").map((l) => Number(l.people));
const most = Math.max(...crowdPeople);

/** Seeded, so every screenshot shows the same hallway. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = seeded(dialData.scene.seed);
const span = HALL.to - HALL.from;
// Two rows, each filled in golden-ratio order: the people already there keep their place when more arrive,
// and every row stays evenly spread at any size.
const CROWD = Array.from({ length: most }, (_, i) => {
  const row = Math.floor(i / 2);
  return {
    x: HALL.from + (((row + 0.5) * 0.618034 + (i % 2) * 0.31 + random() * 0.02) % 1) * span,
    back: i % 2 === 1,
    wheelchair: i % dialData.scene.wheelchairEvery === dialData.scene.wheelchairEvery - 1,
  };
});

type Kind = "student" | "teacher" | "crowd";
const FILL: Record<Kind, string> = { student: "fill-primary", teacher: "fill-foreground", crowd: "fill-crowd" };

/** A pictogram standing on the floor at x: round head, rounded body, two legs. */
function Person({ x, kind, wheelchair = false, scale = 1, label }: { x: number; kind: Kind; wheelchair?: boolean; scale?: number; label?: string }) {
  const h = (kind === "teacher" ? 96 : 84) * scale;
  const head = h * 0.13;
  const bodyW = h * 0.32;
  const fill = FILL[kind];
  const stroke = fill.replace("fill-", "stroke-");
  if (wheelchair) {
    const seat = VIEW.floor - h * 0.34;
    return (
      <g transform={`translate(${x} 0)`}>
        <circle cx={0} cy={seat - h * 0.36 - head} r={head} className={fill} />
        <rect x={-bodyW / 2} y={seat - h * 0.36} width={bodyW} height={h * 0.36} rx={bodyW / 2.4} className={fill} />
        <path d={`M${-bodyW / 2} ${seat}h${bodyW * 1.3}v${h * 0.2}`} className={stroke} strokeWidth={h * 0.07} strokeLinecap="round" fill="none" />
        <circle cx={-h * 0.04} cy={VIEW.floor - h * 0.19} r={h * 0.17} className={stroke} strokeWidth={h * 0.05} fill="none" />
      </g>
    );
  }
  const hip = VIEW.floor - h * 0.34;
  return (
    <g transform={`translate(${x} 0)`}>
      {label ? (
        <text x={0} y={VIEW.floor - h - 14} textAnchor="middle" className="fill-foreground font-bold" fontSize={22}>
          {label}
        </text>
      ) : null}
      <circle cx={0} cy={VIEW.floor - h + head} r={head} className={fill} />
      <rect x={-bodyW / 2} y={VIEW.floor - h + head * 2.2} width={bodyW} height={hip - (VIEW.floor - h + head * 2.2) + h * 0.04} rx={bodyW / 2.4} className={fill} />
      <path d={`M${-bodyW * 0.22} ${hip}L${-bodyW * 0.3} ${VIEW.floor}M${bodyW * 0.22} ${hip}L${bodyW * 0.3} ${VIEW.floor}`} className={stroke} strokeWidth={h * 0.09} strokeLinecap="round" />
      {kind === "student" ? (
        // The band: the student is told apart by shape and label, not by colour alone.
        <rect x={-bodyW / 2} y={hip - h * 0.2} width={bodyW} height={h * 0.07} className="fill-strip" />
      ) : null}
    </g>
  );
}

/** The part of the clock face the alarm may start in. Level 0: none. */
function ClockSector({ deg }: { deg: number }) {
  if (deg <= 0) return null;
  const r = CLOCK.r - 6;
  const a = ((deg - 90) * Math.PI) / 180;
  const end = [CLOCK.x + r * Math.cos(a), CLOCK.y + r * Math.sin(a)];
  return (
    <path
      d={`M${CLOCK.x} ${CLOCK.y - r}A${r} ${r} 0 ${deg > 180 ? 1 : 0} 1 ${end[0]} ${end[1]}`}
      className="stroke-primary"
      strokeWidth={10}
      fill="none"
      data-testid="clock-sector"
    />
  );
}

function Backdrop() {
  // Drawn far past the edges, so wall, sky and floor carry on to the screen edge when the strip is centered.
  return (
    <>
      <rect x={-4000} y={-2000} width={4000 + 1120} height={2000 + VIEW.floor} className="fill-wall" />
      <rect x={1120} y={-2000} width={6000} height={2000 + VIEW.floor} className="fill-outside" />
      <rect x={-4000} y={VIEW.floor} width={12000} height={2000} className="fill-floor" />
      <line x1={-4000} y1={VIEW.floor} x2={8000} y2={VIEW.floor} className="stroke-input" strokeWidth={3} />
    </>
  );
}

function Classroom() {
  return (
    <g>
      <rect x={60} y={90} width={200} height={96} rx={6} className="fill-surface stroke-input" strokeWidth={4} />
      {[120, 240].map((x) => (
        <g key={x}>
          <rect x={x} y={232} width={84} height={9} rx={3} className="fill-input" />
          <path d={`M${x + 8} 241V${VIEW.floor}M${x + 76} 241V${VIEW.floor}`} className="stroke-input" strokeWidth={5} />
        </g>
      ))}
      {/* The bag stays here (step 3). */}
      <rect x={300} y={272} width={26} height={28} rx={7} className="fill-input" />
      <circle cx={CLOCK.x} cy={CLOCK.y} r={CLOCK.r} className="fill-surface stroke-input" strokeWidth={3} />
      <path d={`M${CLOCK.x} ${CLOCK.y}V${CLOCK.y - 15}M${CLOCK.x} ${CLOCK.y}L${CLOCK.x + 11} ${CLOCK.y + 4}`} className="stroke-foreground" strokeWidth={3} strokeLinecap="round" />
      {/* The partition and the classroom door into the hallway. */}
      <rect x={556} y={0} width={10} height={150} className="fill-input" />
    </g>
  );
}

function AlarmBox({ sound }: { sound: number }) {
  return (
    <g>
      {Array.from({ length: sound }, (_, i) => (
        <circle key={i} cx={ALARM.x} cy={ALARM.y} r={RING.first + RING.step * i} className="stroke-alarm" strokeWidth={3} fill="none" data-testid="sound-ring" />
      ))}
      <rect x={ALARM.x - 12} y={ALARM.y - 15} width={24} height={30} rx={4} className="fill-alarm" />
      <circle cx={ALARM.x} cy={ALARM.y - 3} r={5} className="fill-surface" />
      <rect x={ALARM.x - 6} y={ALARM.y + 7} width={12} height={3} rx={1.5} className="fill-surface" />
    </g>
  );
}

function Hallway() {
  return (
    <g>
      {[590, 630, 670, 710].map((x) => (
        <rect key={x} x={x} y={150} width={36} height={150} className="stroke-input" strokeWidth={3} fill="none" />
      ))}
      <rect x={820} y={104} width={72} height={52} rx={4} className="fill-surface stroke-input" strokeWidth={3} />
      {/* The door out, and the exit sign above it. */}
      <rect x={1048} y={150} width={64} height={150} className="fill-surface stroke-input" strokeWidth={6} />
      <rect x={1040} y={98} width={80} height={36} rx={5} className="fill-primary" />
      <g className="stroke-primary-foreground" strokeWidth={4} strokeLinecap="round" fill="none">
        <circle cx={1066} cy={106} r={3} className="fill-primary-foreground" strokeWidth={0} />
        <path d="M1066 112l-2 8 5 7M1064 120l-6 7M1060 116l5-4 6 4M1080 116h14m-5-5 5 5-5 5" />
      </g>
    </g>
  );
}

/** A row of round bushes standing on the floor line, from x0 to x1. */
function hedge(x0: number, x1: number, bush: number, tall: number) {
  let d = `M${x0} ${VIEW.floor}`;
  for (let x = x0; x < x1; x += bush) d += `A${bush / 2} ${tall} 0 0 1 ${x + bush} ${VIEW.floor}`;
  return d + "Z";
}

function Outside() {
  return (
    <g>
      {/* Daylight: a sun with no rays, and a low hedge along the schoolyard, both behind the people and in checked colors. */}
      <circle cx={1556} cy={62} r={22} className="fill-strip stroke-input" strokeWidth={3} />
      <path d={hedge(1290, 2400, 60, 26)} className="fill-floor stroke-input" strokeWidth={3} />
      <rect x={1236} y={218} width={12} height={82} className="fill-input" />
      <circle cx={1242} cy={196} r={44} className="fill-floor stroke-input" strokeWidth={4} />
      {/* The meeting place. */}
      <rect x={1457} y={168} width={6} height={132} className="fill-input" />
      <rect x={1420} y={136} width={80} height={40} rx={5} className="fill-primary" />
      <g className="fill-primary-foreground">
        {[1442, 1460, 1478].map((x) => (
          <circle key={x} cx={x} cy={156} r={5} />
        ))}
      </g>
    </g>
  );
}

function Crowd({ level, still = false }: { level: number; still?: boolean }) {
  const people = crowdPeople[level];
  const shown = CROWD.slice(0, people);
  const order = [...shown.filter((p) => p.back), ...shown.filter((p) => !p.back)];
  return (
    <g data-testid="crowd" data-people={people}>
      {order.map((p) => (
        // A person who just arrived walks in from the left; the ones already there stay put.
        // The front row stands nearer, on the floor band; the back row is smaller, so heads stay apart.
        <g key={`${p.x}`} transform={p.back ? undefined : `translate(0 ${FRONT_ROW})`}>
          <g className={still ? undefined : "qd-walk-in"} style={still ? undefined : { animationDuration: `${dialData.scene.walkInS}s` }}>
            <Person x={p.x} kind="crowd" wheelchair={p.wheelchair} scale={p.back ? 0.72 : 0.84} />
          </g>
        </g>
      ))}
    </g>
  );
}

function Camera({ view, className, children }: { view: readonly [number, number]; className: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`${view[0]} 0 ${view[1] - view[0]} ${VIEW.height}`}
      preserveAspectRatio="xMidYMid meet"
      className={`absolute inset-0 size-full overflow-visible ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Where the drill is: the zone the camera shows on a phone, and where the student and the teacher stand. */
export type DrillPlace = { zone: readonly [number, number]; you: number; teacher: number; moveS: number };

/** Moves smoothly to x, but only when x changes because the student pressed something. */
function Mover({ x, seconds, children }: { x: number; seconds: number; children: ReactNode }) {
  return (
    <g className="qd-move" style={{ transform: `translateX(${x}px)`, transitionDuration: `${seconds}s` }}>
      {children}
    </g>
  );
}

/**
 * The scene. On the start screen it has two cameras: the whole strip from the `wide` breakpoint up, and on smaller
 * screens the part with the clock, the alarm and the hallway, so the effect of all three dials is visible at once.
 * During a drill (`place`), the small camera follows the current zone and the student and teacher walk through it.
 * `rings` is how loud the alarm is right now; without it the rings show the Sound dial.
 */
export function Scene({ dials, label, you, place, rings }: { dials: Dials; label: string; you: string; place?: DrillPlace; rings?: number }) {
  const people = place ? (
    <>
      <Mover x={place.teacher} seconds={place.moveS}><Person x={0} kind="teacher" /></Mover>
      <Mover x={place.you} seconds={place.moveS}><Person x={0} kind="student" label={you} /></Mover>
    </>
  ) : (
    <>
      <Person x={470} kind="teacher" />
      <Person x={372} kind="student" label={you} />
    </>
  );
  const content = (
    <>
      <Backdrop />
      <Classroom />
      <Hallway />
      <Outside />
      <ClockSector deg={clockDegs[dials.surprise]} />
      <AlarmBox sound={rings ?? dials.sound} />
      <Crowd level={dials.crowd} />
      {people}
    </>
  );
  const small = place ? (
    <Camera view={[0, place.zone[1] - place.zone[0]]} className="wide:hidden">
      <Mover x={-place.zone[0]} seconds={place.moveS}>{content}</Mover>
    </Camera>
  ) : (
    <Camera view={CAMERAS.start} className="wide:hidden">{content}</Camera>
  );
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative overflow-hidden bg-wall wide:h-scene-wide ${place ? "h-scene-drill" : "h-scene-start"}`}
      data-testid="scene"
      data-you={place?.you}
    >
      {small}
      <Camera view={CAMERAS.whole} className="max-wide:hidden">{content}</Camera>
    </div>
  );
}

const PICTURES = { sound: "440 30 120 80", surprise: "360 20 120 80", crowd: "700 144 288 192" } as const;

/** A close-up of the part of the scene one dial changes, with that dial turned up (data/dials.json: pictureLevel). */
export function DialPicture({ dial }: { dial: keyof typeof PICTURES }) {
  const level = dialData.scene.pictureLevel[dial];
  return (
    <svg viewBox={PICTURES[dial]} className="block w-full rounded-lg" aria-hidden="true" focusable="false">
      <Backdrop />
      <Classroom />
      <Hallway />
      {dial === "surprise" ? <ClockSector deg={clockDegs[level]} /> : null}
      <AlarmBox sound={dial === "sound" ? level : 0} />
      {dial === "crowd" ? <Crowd level={level} still /> : null}
    </svg>
  );
}

/** The strip on the printed plan: the whole school, nobody in the hallway, the student and teacher at the meeting place. */
export function PlanStrip({ you }: { you: string }) {
  return (
    <svg viewBox="0 90 1600 240" preserveAspectRatio="xMidYMid slice" className="block w-full" aria-hidden="true" focusable="false">
      <Backdrop />
      <Classroom />
      <Hallway />
      <Outside />
      <AlarmBox sound={0} />
      <Person x={1530} kind="teacher" />
      <Person x={1380} kind="student" label={you} />
    </svg>
  );
}

/**
 * One step of the drill as a still picture for the printed plan: the camera zone of that step, nobody else in the
 * hallway, the student and the teacher where they stand in the drill. `rows` crops the scene top to bottom.
 */
export function StepPicture({ zone, rows, you, teacher, rings, youLabel }: {
  zone: readonly [number, number];
  rows: readonly [number, number];
  you: number;
  teacher: number;
  rings: number;
  youLabel: string;
}) {
  return (
    <svg
      viewBox={`${zone[0]} ${rows[0]} ${zone[1] - zone[0]} ${rows[1] - rows[0]}`}
      preserveAspectRatio="xMidYMid slice"
      className="block w-full"
      aria-hidden="true"
      focusable="false"
    >
      <Backdrop />
      <Classroom />
      <Hallway />
      <Outside />
      <AlarmBox sound={rings} />
      <Person x={teacher} kind="teacher" />
      <Person x={you} kind="student" label={youLabel} />
    </svg>
  );
}
