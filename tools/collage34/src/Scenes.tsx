import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";

// Editorial halftone paper-collage scenes (free re-creation of the "collage b-roll" look):
// flat colour paper fields, halftone photo cut-outs with cream keylines, coloured cardstock, soft shadows.
// Every piece assembles from an empty field; no camera move, no shake.

const CREAM = "#F6ECD4";
const SHADOW = "drop-shadow(0px 12px 14px rgba(0,0,0,0.30))";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// [start, end] per scene. Only the first entry matters for the black fade-in in Wamda.tsx.
export const SHOTS: Record<string, [number, number]> = { all: [0, 40] };

type SceneDef = { s: number; e: number; bg: string; body: React.FC<{ t: number }> };

const useT = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps; };
const useSpring = (t0: number, damping = 15, stiffness = 110) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return spring({ frame: f - t0 * fps, fps, config: { damping, stiffness, mass: 0.9 } });
};

// A paper cut-out: enters from (dx,dy,r0) and settles at (x,y,rot). x,y = centre in px. drift = slow move after landing.
const Piece: React.FC<{ src: string; x: number; y: number; w: number; t0: number; from?: [number, number, number]; rot?: number; drift?: [number, number, number]; flip?: boolean; z?: number }> = ({ src, x, y, w, t0, from = [0, -900, -8], rot = 0, drift = [0, 0, 1], flip, z = 1 }) => {
  const t = useT(); const k = useSpring(t0);
  if (t < t0) return null;
  const d = Math.max(0, t - t0) / drift[2];
  const px = x + from[0] * (1 - k) + drift[0] * d, py = y + from[1] * (1 - k) + drift[1] * d;
  const r = rot + from[2] * (1 - k);
  return (
    <Img src={staticFile(`cut/${src}.png`)} style={{ position: "absolute", left: px - w / 2, top: py, width: w, transform: `translateY(-50%) rotate(${r}deg) scaleX(${flip ? -1 : 1})`, filter: SHADOW, zIndex: z }} />
  );
};

// Coloured cardstock rectangle / circle with cream keyline.
const Card: React.FC<{ x: number; y: number; w: number; h: number; color: string; t0: number; from?: [number, number, number]; rot?: number; round?: boolean; grow?: "up" | "right"; z?: number; children?: React.ReactNode }> = ({ x, y, w, h, color, t0, from = [0, 0, 0], rot = 0, round, grow, z = 0, children }) => {
  const t = useT(); const k = useSpring(t0, 18, 90);
  if (t < t0) return null;
  const sc = grow ? 1 : 0.4 + 0.6 * k;
  const gw = grow === "right" ? w * Math.min(k, 1) : w, gh = grow === "up" ? h * Math.min(k, 1) : h;
  return (
    <div style={{ position: "absolute", left: x - w / 2 + from[0] * (1 - k), top: (grow === "up" ? y + h / 2 - gh : y - h / 2) + from[1] * (1 - k), width: gw, height: gh, background: color, border: `8px solid ${CREAM}`, borderRadius: round ? "50%" : 6, transform: `rotate(${rot + from[2] * (1 - k)}deg) scale(${sc})`, opacity: Math.min(1, k * 2), filter: SHADOW, zIndex: z, overflow: "hidden" }}>{children}</div>
  );
};

// Dashed route line that draws itself on (cream underlay + coloured dashes).
const Route: React.FC<{ d: string; t0: number; t1: number; color?: string; width?: number; z?: number }> = ({ d, t0, t1, color = "#D7332A", width = 16, z = 2 }) => {
  const t = useT();
  if (t < t0) return null;
  const p = interpolate(t, [t0, t1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const id = `m${Math.round(t0 * 100)}`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, zIndex: z, filter: "drop-shadow(0px 6px 6px rgba(0,0,0,0.25))" }}>
      <defs><mask id={id}><path d={d} stroke="white" strokeWidth={width * 3} fill="none" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} strokeLinecap="round" /></mask></defs>
      <g mask={`url(#${id})`}>
        <path d={d} stroke={CREAM} strokeWidth={width + 12} fill="none" strokeLinecap="round" strokeDasharray="38 22" />
        <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray="38 22" />
      </g>
    </svg>
  );
};

// Red paper "X" (two crossed strips) that says "did not exist yet".
const Cross: React.FC<{ x: number; y: number; s: number; t0: number }> = ({ x, y, s, t0 }) => (
  <>
    <Card x={x} y={y} w={s} h={34} color="#D7332A" t0={t0} rot={45} z={5} />
    <Card x={x} y={y} w={s} h={34} color="#D7332A" t0={t0 + 0.12} rot={-45} z={5} />
  </>
);

// Ink lines appearing on a scroll (abstract strokes, no letters).
const Ink: React.FC<{ x: number; y: number; w: number; t0: number; n: number; gap?: number }> = ({ x, y, w, t0, n, gap = 46 }) => {
  const t = useT();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, zIndex: 3 }}>
      {Array.from({ length: n }).map((_, i) => {
        const p = interpolate(t, [t0 + i * 0.7, t0 + i * 0.7 + 0.65], [0, 1], clamp);
        const yy = y + i * gap, x1 = x + w / 2, x0 = x - w / 2;
        const d = `M ${x1} ${yy} C ${x1 - w * 0.25} ${yy - 10}, ${x1 - w * 0.45} ${yy + 10}, ${x1 - w * 0.6} ${yy} S ${x0 + w * 0.1} ${yy - 8}, ${x0} ${yy}`;
        return <path key={i} d={d} stroke="#2A221B" strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />;
      })}
    </svg>
  );
};


// A real-motion AI clip (Wan 2.2 on Kaggle) mounted as a big paper photo card on the colour field.
const VideoCard: React.FC<{ src: string; s: number; x?: number; y?: number; w?: number; h?: number; rot?: number }> = ({ src, s, x = 540, y = 800, w = 880, h = 1000, rot = -2 }) => {
  const k = useSpring(s, 18, 100); const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2 + 900 * (1 - k), width: w, height: h, border: `14px solid ${CREAM}`, borderRadius: 6, transform: `rotate(${rot}deg)`, filter: SHADOW, overflow: "hidden", background: "#222" }}>
      <Sequence from={Math.round(s * fps)} layout="none"><OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></Sequence>
    </div>
  );
};
const USE_WAN = false;
// Collage fallback when Kaggle clips are unavailable.
const Sprout: React.FC<{ t0: number }> = ({ t0 }) => {
  const t = useT();
  if (t < t0) return null;
  const g = interpolate(t, [t0, t0 + 3.2], [0.05, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return <Img src={staticFile("cut/palm.png")} style={{ position: "absolute", left: 540 - 230, top: 1080 - 900 * g, width: 460, height: 900 * g, objectFit: "fill", filter: SHADOW, zIndex: 2 }} />;
};
const W1c: React.FC<{ t: number }> = () => (
  <>
    <Card x={540} y={760} w={560} h={560} color="#F0C24A" t0={0} round />
    <Piece src="seed" x={540} y={760} w={300} t0={0.05} from={[0, -1000, -20]} rot={-12} drift={[0, 0, 1]} z={3} />
    <Piece src="hourglass" x={850} y={1080} w={200} t0={1.3} from={[600, 0, 8]} z={4} />
  </>
);
const W2c: React.FC<{ t: number }> = () => (
  <>
    <Card x={540} y={1180} w={1200} h={240} color="#8A5A2B" t0={15.1} from={[0, 300, 0]} z={3} />
    <Piece src="seed" x={540} y={1110} w={120} t0={15.15} from={[0, -900, 0]} rot={-10} z={4} />
    <Sprout t0={15.4} />
  </>
);
const W1: React.FC<{ t: number }> = (p) => USE_WAN ? <VideoCard src="wan1.mp4" s={0} rot={-2} /> : <W1c {...p} />;
const W2: React.FC<{ t: number }> = (p) => USE_WAN ? <VideoCard src="wan2.mp4" s={15.1} rot={2} /> : <W2c {...p} />;

// Golden pollen dots drifting from the left palm to the right palm.
const Pollen: React.FC<{ t0: number; t1: number }> = ({ t0, t1 }) => {
  const t = useT();
  if (t < t0 || t > t1 + 1.2) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, zIndex: 6 }}>
      {Array.from({ length: 18 }).map((_, i) => {
        const st = t0 + (i % 9) * 0.12;
        const p = interpolate(t, [st, st + 1.4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
        const op = interpolate(t, [st, st + 0.15, st + 1.3, st + 1.4], [0, 1, 1, 0], clamp);
        const x = 330 + p * 430 + (i % 3) * 18;
        const y = 640 + (i % 5) * 26 - Math.sin(p * Math.PI) * (140 + (i % 4) * 30);
        return <circle key={i} cx={x} cy={y} r={9 + (i % 3) * 3} fill="#FFD400" stroke={CREAM} strokeWidth={4} opacity={op} />;
      })}
    </svg>
  );
};

// ---------------- scenes ----------------
const A: React.FC<{ t: number }> = () => (
  <>
    <Card x={540} y={1190} w={1200} h={300} color="#4FA3C7" t0={8.9} from={[0, 400, 0]} />
    <Piece src="fortress" x={540} y={640} w={640} t0={3.2} from={[0, -1000, -6]} rot={-2} />
    <Piece src="digger" x={330} y={1060} w={360} t0={5.3} from={[-700, 0, -6]} z={3} />
    <Piece src="jar" x={790} y={1060} w={260} t0={6.5} from={[700, 0, 6]} z={3} />
    <Piece src="seed" x={700} y={860} w={80} t0={6.9} from={[90, 200, 0]} rot={-20} z={4} />
    <Piece src="seed" x={800} y={820} w={80} t0={7.05} from={[0, 240, 0]} rot={10} z={4} />
    <Piece src="seed" x={890} y={870} w={80} t0={7.2} from={[-90, 200, 0]} rot={30} z={4} />
  </>
);
const B: React.FC<{ t: number }> = () => (
  <>
    <Piece src="drawer" x={480} y={820} w={560} t0={10.1} from={[0, 1000, 0]} rot={-2} />
    <Piece src="seed" x={480} y={1000} w={90} t0={10.6} from={[0, -900, 0]} rot={15} z={3} />
    <Piece src="hourglass" x={840} y={1080} w={260} t0={11.1} from={[600, 0, 8]} z={4} />
  </>
);
const C: React.FC<{ t: number }> = () => (
  <>
    <Card x={760} y={700} w={260} h={260} color="#F0C24A" t0={12.6} round />
    <Piece src="scientist" x={420} y={880} w={520} t0={12.65} from={[-800, 0, -5]} z={3} />
    <Piece src="seed" x={760} y={700} w={110} t0={13.0} from={[0, -900, 0]} rot={-15} drift={[0, 20, 2]} z={4} />
  </>
);
const D: React.FC<{ t: number }> = () => (
  <>
    <Card x={540} y={1230} w={1200} h={240} color="#E9C27A" t0={20.0} from={[0, 300, 0]} />
    <Piece src="palm" x={290} y={820} w={420} t0={20.1} from={[-700, 0, -6]} z={2} />
    <Piece src="palm" x={800} y={820} w={420} t0={20.5} from={[700, 0, 6]} flip z={2} />
    <Pollen t0={21.7} t1={23.0} />
    <Piece src="dates" x={770} y={830} w={200} t0={23.5} from={[0, -900, 0]} rot={-4} z={4} />
    <Piece src="dates" x={860} y={880} w={170} t0={23.85} from={[0, -900, 0]} rot={6} z={4} />
  </>
);
const G: React.FC<{ t: number }> = () => (
  <>
    <Piece src="palm" x={540} y={1000} w={460} t0={26.5} from={[0, 900, 0]} />
    <Piece src="dates" x={620} y={1010} w={190} t0={26.9} from={[0, -900, 0]} z={3} />
  </>
);

const SCENES: SceneDef[] = [
  { s: 0, e: 3.1, bg: "#E3A92B", body: W1 },
  { s: 3.1, e: 10.0, bg: "#D99A1E", body: A },
  { s: 10.0, e: 12.5, bg: "#1F8A84", body: B },
  { s: 12.5, e: 15.1, bg: "#D9572B", body: C },
  { s: 15.1, e: 20.0, bg: "#2A6B52", body: W2 },
  { s: 20.0, e: 26.4, bg: "#5B3A8C", body: D },
  { s: 26.4, e: 40, bg: "#0B1530", body: G },
];

// Each scene is a sheet of coloured paper that slides in over the previous one (0.4 s), then its pieces assemble.
export const World: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill>
      {SCENES.map((sc, i) => {
        const next = SCENES[i + 1];
        if (t < sc.s - 0.4 && i > 0) return null;
        if (next && t > next.s + 0.05) return null;
        const slide = i === 0 ? 0 : interpolate(t, [sc.s - 0.4, sc.s], [1, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
        const Body = sc.body;
        return (
          <AbsoluteFill key={i} style={{ transform: `translateX(${slide * 1100}px)`, background: sc.bg, boxShadow: i ? "-20px 0 40px rgba(0,0,0,0.35)" : undefined, borderLeft: i && slide > 0 ? `10px solid ${CREAM}` : undefined, overflow: "hidden" }}>
            <Body t={t} />
            <Img src={staticFile("grain.png")} style={{ position: "absolute", width: 1080, height: 1920, mixBlendMode: "multiply", opacity: 0.55, zIndex: 20 }} />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

export const CHIPS: [number, number, string, string?][] = [
  [0.5, 3.0, "عمرها نحو 2000 عام"],
  [10.3, 12.4, "40 عاماً في درج"],
  [13.4, 15.0, "عام 2005"],
  [17.0, 19.8, "أقدم بذرة أُنبتت"],
];
export const CTA_S = 26.4;
