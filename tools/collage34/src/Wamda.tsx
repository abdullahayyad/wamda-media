import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import words from "./words.json";
import { World, SHOTS, CHIPS, CTA_S } from "./Scenes";

loadFont({ family: "Cairo", url: staticFile("Cairo.ttf"), weight: "200 1000" });
const NAVY = "#0B1530";
const YEL = "#FFD400";
type W = [number, number, string];
const WORDS = words as W[];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
// ---------- caption pages ----------
const pages = (() => {
  const out: { s: number; e: number; w: W[] }[] = [];
  let cur: W[] = [];
  WORDS.forEach((w, i) => {
    const next = WORDS[i + 1];
    cur.push(w);
    const punct = /[،.!؟]$/.test(w[2]);
    const gap = next ? next[0] - w[1] > 0.3 : true;
    if (punct || cur.length >= 4 || gap || !next) {
      out.push({ s: cur[0][0], e: next ? next[0] : w[1] + 1, w: cur });
      cur = [];
    }
  });
  return out;
})();

const Captions: React.FC = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const t = frame / fps;
  const page = pages.find((p) => t >= p.s && t < p.e);
  if (!page) return null;
  const first = page === pages[0];
  return (
    <div style={{ position: "absolute", top: 1330, left: 50, right: 60, display: "flex", justifyContent: "center" }}>
      <div dir="rtl" lang="ar" style={{ textAlign: "center", lineHeight: 1.45 }}>
        {page.w.map(([s, e, w], i) => {
          const pop = spring({ frame: frame - s * fps, fps, config: { damping: 12, stiffness: 180 } });
          const active = t >= s && t < e + 0.05;
          const shown = t >= s - 0.02;
          return (
            <span key={i} style={{ display: "inline-block", margin: "0 12px", fontSize: first ? 88 : 76, fontWeight: 900, color: active ? YEL : "white", opacity: shown ? 1 : 0.0, scale: String(shown ? 0.6 + 0.4 * Math.min(pop, 1.1) : 0.6), translate: `0px ${shown ? (1 - Math.min(pop, 1)) * 30 : 30}px`, textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.6)", WebkitTextStroke: "3px #0B1530", paintOrder: "stroke fill" }}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Brand: React.FC = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const k = spring({ frame, fps, config: { damping: 200 } });
  return (
    <div style={{ position: "absolute", top: 90, width: "100%", display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ background: YEL, color: NAVY, fontSize: 64, fontWeight: 900, borderRadius: 60, padding: "4px 54px" }}>ومضة</div>
    </div>
  );
};

const Progress: React.FC = () => {
  const frame = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  return <div style={{ position: "absolute", bottom: 0, right: 0, height: 14, width: `${(frame / durationInFrames) * 100}%`, background: YEL }} />;
};

const CTA: React.FC<{ s: number }> = ({ s }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  if (frame < s * fps) return null;
  const k = spring({ frame: frame - s * fps, fps, config: { damping: 10, stiffness: 120 } });
  return (
    <div style={{ position: "absolute", top: 420, width: "100%", display: "flex", justifyContent: "center", scale: String(k) }}>
      <div style={{ background: YEL, color: NAVY, fontSize: 150, fontWeight: 900, borderRadius: 100, padding: "0 90px", boxShadow: "0 0 80px rgba(255,212,0,0.6)" }}>ومضة</div>
    </div>
  );
};

const Fades: React.FC = () => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const t = frame / fps;
  let o = interpolate(t, [0, 0.15], [1, 0], { extrapolateRight: "clamp" });
  for (const b of Object.values(SHOTS).slice(1).map((x) => x[0])) {
    const d = Math.abs(t - b);
    if (d < 0.18) o = Math.max(o, 1 - d / 0.18);
  }
  return <AbsoluteFill style={{ background: "black", opacity: o }} />;
};

const Chip: React.FC<{ s: number; e: number; children: React.ReactNode; color?: string }> = ({ s, e, children, color = YEL }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < s || t > e) return null;
  const k = spring({ frame: frame - s * fps, fps, config: { damping: 12, stiffness: 160 } });
  const out = interpolate(t, [e - 0.25, e], [1, 0], { extrapolateLeft: "clamp" });
  return (
    <div style={{ position: "absolute", top: 230, width: "100%", display: "flex", justifyContent: "center", opacity: out, scale: String(k) }}>
      <div dir="rtl" style={{ background: "rgba(11,21,48,0.75)", border: `4px solid ${color}`, color, fontSize: 62, fontWeight: 900, borderRadius: 40, padding: "0 40px" }}>{children}</div>
    </div>
  );
};

export const Wamda: React.FC = () => (
  <AbsoluteFill style={{ fontFamily: "Cairo", backgroundColor: "#040814" }}>
    <World />
    <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(4,8,20,0.45) 0%, rgba(4,8,20,0) 20%, rgba(4,8,20,0) 62%, rgba(4,8,20,0.8) 100%)" }} />
    <Brand />
    {CHIPS.map(([s, e, txt, col], i) => <Chip key={i} s={s} e={e} color={col}>{txt}</Chip>)}
    <CTA s={CTA_S} />
    <Captions />
    <Progress />
    <Fades />
    <Audio src={staticFile("a.mp3")} />
  </AbsoluteFill>
);
