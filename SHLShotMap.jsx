// ═══════════════════════════════════════════════════════════════════════════
// SHLShotMap.jsx — Reusable shot map component for any SHL game
//
// Props:
//   data — output from transformGameData() in shl-data-transformer.js
//
// Usage:
//   import SHLShotMap from './SHLShotMap';
//   import { useSHLGameData } from './lib/useSHLGameData';
//
//   function GamePage({ gameUuid }) {
//     const { data, loading, error } = useSHLGameData(gameUuid);
//     if (loading) return <div>Laddar...</div>;
//     if (error) return <div>Fel: {error}</div>;
//     return <SHLShotMap data={data} />;
//   }
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useMemo } from "react";
import { SHL_TEAM_COLORS } from "./lib/shl-data-transformer";

// ─── Coordinate mapping ──────────────────────────────────────────────────
// SHL API coordinates (InStat European rink, 61x30m):
//   X: ~20 (goal line) to ~260 (center ice)
//   Y: -120 to +120 (lateral, 0 = center)
// We offset X by 20 so goal line = 0, then map linearly to SVG.

function mapShotToSVG(shot, goalX, cY, halfW, halfH, isHome) {
  const adjX = Math.max(shot.x - 20, 0);
  const maxAdjX = 240;
  const maxYv = 120;
  const cy = Math.min(Math.max(shot.y, -maxYv), maxYv);
  const dist = (adjX / maxAdjX) * halfW * 0.78;
  const lat = (cy / maxYv) * halfH * 0.78;

  if (isHome) {
    return { x: goalX - dist, y: cY + lat };
  } else {
    return { x: goalX + dist, y: cY - lat };
  }
}

// ─── Full Rink SVG ───────────────────────────────────────────────────────
function FullRink({ shots, hovered, onHover, onLeave, homeCode, awayCode, homeLogo, awayLogo }) {
  const W = 900, H = 420, P = 20, CR = 48;
  const cX = W / 2, cY = H / 2;
  const rL = P, rR = W - P, rT = P, rB = H - P;
  const halfW = (W - 2 * P) / 2, halfH = (H - 2 * P) / 2;
  const goalR = rR - 30, goalL = rL + 30;
  const hC = (SHL_TEAM_COLORS[homeCode] || SHL_TEAM_COLORS.LIF).primary;
  const aC = (SHL_TEAM_COLORS[awayCode] || SHL_TEAM_COLORS.HV71).primary;
  const hS = (SHL_TEAM_COLORS[homeCode] || SHL_TEAM_COLORS.LIF).secondary;
  const aS = (SHL_TEAM_COLORS[awayCode] || SHL_TEAM_COLORS.HV71).secondary;
  const fcR = 56, fcDist = 105, fcLat = 85;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      <defs>
        <linearGradient id="ice" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e6ecf3" /><stop offset="50%" stopColor="#dae3ee" /><stop offset="100%" stopColor="#e6ecf3" />
        </linearGradient>
        <filter id="gs"><feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.3" /></filter>
        <radialGradient id="gp" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#ef4444" stopOpacity="0.5" /><stop offset="100%" stopColor="#ef4444" stopOpacity="0" /></radialGradient>
      </defs>

      {/* Rink */}
      <rect x={rL} y={rT} width={W - 2 * P} height={H - 2 * P} rx={CR} ry={CR} fill="url(#ice)" stroke="#7a8ea3" strokeWidth="3" />
      <rect x={rL + 2} y={rT + 2} width={W - 2 * P - 4} height={H - 2 * P - 4} rx={CR - 2} ry={CR - 2} fill="none" stroke="#bcc8d8" strokeWidth="1" />

      {/* Center line & circle */}
      <line x1={cX} y1={rT} x2={cX} y2={rB} stroke="#C8102E" strokeWidth="3" opacity="0.5" />
      <circle cx={cX} cy={cY} r={56} fill="none" stroke="#1a55a0" strokeWidth="2" opacity="0.3" />
      <circle cx={cX} cy={cY} r={4} fill="#1a55a0" opacity="0.4" />

      {/* Blue lines */}
      <line x1={cX - halfW * 0.38} y1={rT} x2={cX - halfW * 0.38} y2={rB} stroke="#1a55a0" strokeWidth="5" opacity="0.28" />
      <line x1={cX + halfW * 0.38} y1={rT} x2={cX + halfW * 0.38} y2={rB} stroke="#1a55a0" strokeWidth="5" opacity="0.28" />

      {/* Goal lines */}
      <line x1={goalL} y1={rT + 35} x2={goalL} y2={rB - 35} stroke="#C8102E" strokeWidth="2" opacity="0.35" />
      <line x1={goalR} y1={rT + 35} x2={goalR} y2={rB - 35} stroke="#C8102E" strokeWidth="2" opacity="0.35" />

      {/* Goals */}
      <rect x={rL + 6} y={cY - 16} width={16} height={32} rx="3" fill="#333" fillOpacity="0.08" stroke="#666" strokeWidth="1.5" />
      <rect x={rR - 22} y={cY - 16} width={16} height={32} rx="3" fill="#333" fillOpacity="0.08" stroke="#666" strokeWidth="1.5" />

      {/* Creases */}
      <path d={`M ${goalL} ${cY - 26} A 26 26 0 0 1 ${goalL} ${cY + 26}`} fill="#5a9fd4" fillOpacity="0.08" stroke="#1a55a0" strokeWidth="1.5" opacity="0.35" />
      <path d={`M ${goalR} ${cY - 26} A 26 26 0 0 0 ${goalR} ${cY + 26}`} fill="#5a9fd4" fillOpacity="0.08" stroke="#1a55a0" strokeWidth="1.5" opacity="0.35" />

      {/* Faceoff circles */}
      {[[goalL + fcDist, cY - fcLat], [goalL + fcDist, cY + fcLat], [goalR - fcDist, cY - fcLat], [goalR - fcDist, cY + fcLat]].map(([fx, fy], i) => (
        <g key={i}><circle cx={fx} cy={fy} r={fcR} fill="none" stroke="#C8102E" strokeWidth="1.5" opacity="0.2" /><circle cx={fx} cy={fy} r={4} fill="#C8102E" opacity="0.3" /></g>
      ))}
      {[[cX - halfW * 0.38, cY - fcLat], [cX - halfW * 0.38, cY + fcLat], [cX + halfW * 0.38, cY - fcLat], [cX + halfW * 0.38, cY + fcLat]].map(([fx, fy], i) => (
        <circle key={`n${i}`} cx={fx} cy={fy} r={4} fill="#C8102E" opacity="0.25" />
      ))}

      {/* Team logos on rink */}
      {awayLogo && <image href={awayLogo} x={goalL + 40} y={rB - 32} width="22" height="22" opacity="0.2" />}
      {homeLogo && <image href={homeLogo} x={goalR - 62} y={rB - 32} width="22" height="22" opacity="0.2" />}

      {/* Shot markers — only saves and goals shown on rink */}
      {shots.map(shot => {
        if (shot.result === "miss" || shot.result === "blocked" || shot.result === "post") return null;
        const isHome = shot.place === "home";
        const { x: sx, y: sy } = mapShotToSVG(shot, isHome ? goalR : goalL, cY, halfW, halfH, isHome);
        const color = isHome ? hC : aC;
        const txtC = isHome ? hS : aS;
        const isGoal = shot.result === "goal";
        const isH = hovered === shot.eventId;
        const baseR = isGoal ? 9 : 5;
        const r = isH ? baseR + 3 : baseR;

        return (
          <g key={shot.eventId} onMouseEnter={() => onHover(shot.eventId)} onMouseLeave={onLeave} style={{ cursor: "pointer" }}>
            {isGoal && <circle cx={sx} cy={sy} r={18} fill="url(#gp)" opacity={0.7}>
              <animate attributeName="r" values="14;22;14" dur="2.5s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.7;0.2;0.7" dur="2.5s" repeatCount="indefinite" />
            </circle>}
            <circle cx={sx} cy={sy} r={r}
              fill={color} fillOpacity={isGoal ? 1 : 0.65}
              stroke={isGoal ? "#fff" : "rgba(255,255,255,0.35)"}
              strokeWidth={isGoal ? 2.5 : 1}
              filter={isH ? "url(#gs)" : "none"}
              style={{ transition: "all 0.15s ease" }} />
            {isGoal && <text x={sx} y={sy + 1} textAnchor="middle" dominantBaseline="central" fontSize="9" fill={txtC} fontWeight="900" style={{ pointerEvents: "none" }}>★</text>}
            {isH && (
              <g>
                <rect x={Math.max(rL, Math.min(sx - 120, rR - 240))} y={sy - 44} width={240} height={34} rx="7" fill="rgba(8,12,20,0.95)" stroke={color} strokeWidth="1.5" />
                <text x={Math.max(rL + 120, Math.min(sx, rR - 120))} y={sy - 23} textAnchor="middle" fontSize="10.5" fill="#fff" fontFamily="'JetBrains Mono',monospace" fontWeight="500">
                  #{shot.p} {shot.ln} · P{shot.period} {shot.time} · {isGoal ? "MÅL" : "RÄDDNING"}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ─── UI Helpers ──────────────────────────────────────────────────────────
function StatBar({ label, home, away, hc, ac, sfx = "" }) {
  const t = home + away || 1;
  const hp = (home / t) * 100;
  return (
    <div style={{ marginBottom: 11 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontFamily: "'JetBrains Mono',monospace", color: "#94a3b8", marginBottom: 4 }}>
        <span style={{ color: hc, fontWeight: 700, minWidth: 28 }}>{home}{sfx}</span>
        <span style={{ textTransform: "uppercase", letterSpacing: 1.5, fontSize: 9.5 }}>{label}</span>
        <span style={{ color: ac, fontWeight: 700, minWidth: 28, textAlign: "right" }}>{away}{sfx}</span>
      </div>
      <div style={{ display: "flex", height: 5, borderRadius: 3, overflow: "hidden", background: "#1e293b", gap: 2 }}>
        <div style={{ width: `${hp}%`, background: hc, transition: "width 0.5s ease", borderRadius: 3 }} />
        <div style={{ width: `${100 - hp}%`, background: ac, transition: "width 0.5s ease", borderRadius: 3 }} />
      </div>
    </div>
  );
}

function Pill({ children, active, onClick, color, small }) {
  return (
    <button onClick={onClick} style={{
      background: active ? (color ? `${color}20` : "rgba(96,165,250,0.15)") : "rgba(30,41,59,0.5)",
      border: `1px solid ${active ? (color || "rgba(96,165,250,0.4)") : "rgba(100,116,139,0.15)"}`,
      borderRadius: 8, padding: small ? "4px 8px" : "5px 13px", fontSize: small ? 10 : 11,
      fontFamily: "'JetBrains Mono',monospace", fontWeight: 600,
      color: active ? "#f8fafc" : "#64748b", cursor: "pointer",
      transition: "all 0.15s ease", letterSpacing: 0.5,
    }}>{children}</button>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────
export default function SHLShotMap({ data }) {
  const [period, setPeriod] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [team, setTeam] = useState("all");
  const [ppFilter, setPpFilter] = useState("all");

  if (!data) return null;

  const { game, events, goals, homeStats, awayStats, ppWindows } = data;
  const homeCode = game.home.code;
  const awayCode = game.away.code;
  const hC = (SHL_TEAM_COLORS[homeCode] || { primary: "#0074D9" }).primary;
  const aC = (SHL_TEAM_COLORS[awayCode] || { primary: "#e8c845" }).primary;

  const filtered = useMemo(() => {
    let s = events;
    if (period > 0) s = s.filter(e => e.period === period);
    if (team === "home") s = s.filter(e => e.place === "home");
    if (team === "away") s = s.filter(e => e.place === "away");
    if (ppFilter === "pp_home") s = s.filter(e => e.isHomePP);
    if (ppFilter === "pp_away") s = s.filter(e => e.isAwayPP);
    return s;
  }, [events, period, team, ppFilter]);

  const periods = [...new Set(events.map(e => e.period))].sort();
  const hs = homeStats;
  const as_ = awayStats;
  const statusLabel = game.isLive ? "LIVE" : game.isEnded ? "AVSLUTAD" : game.gameState;

  return (
    <div style={{ background: "#080c14", fontFamily: "'Inter',-apple-system,sans-serif", color: "#e2e8f0" }}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg,#0c1220,#141e30)", borderBottom: "1px solid rgba(100,116,139,0.15)", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {game.isLive && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 8px #22c55e", animation: "pulse 2s infinite" }} />}
          <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", color: "#475569", textTransform: "uppercase", letterSpacing: 2 }}>
            {game.gameType} {game.round ? `· Omgång ${game.round}` : ""} · Skottkarta
          </span>
        </div>
        <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", color: "#334155" }}>{game.date}</span>
      </div>

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "12px 12px 40px" }}>
        {/* Scoreboard */}
        <div style={{ background: "linear-gradient(180deg,#111827,#0d1117)", borderRadius: 14, border: "1px solid rgba(100,116,139,0.12)", padding: "16px 20px", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, justifyContent: "flex-end" }}>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: hC, fontFamily: "'JetBrains Mono',monospace" }}>{homeCode}</div>
                <div style={{ fontSize: 9, color: "#64748b" }}>{game.home.name}</div>
              </div>
              {game.home.logo && <img src={game.home.logo} alt={homeCode} style={{ width: 36, height: 36 }} onError={e => { e.target.style.display = 'none' }} />}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 42, fontWeight: 900, color: "#f8fafc", fontFamily: "'JetBrains Mono',monospace", lineHeight: 1 }}>{game.home.score}</span>
              <span style={{
                fontSize: 9, fontWeight: 700, padding: "3px 8px", borderRadius: 4, letterSpacing: 2,
                background: game.isLive ? "rgba(34,197,94,0.15)" : "rgba(100,116,139,0.1)",
                color: game.isLive ? "#22c55e" : "#64748b",
                fontFamily: "'JetBrains Mono',monospace",
              }}>{statusLabel}</span>
              <span style={{ fontSize: 42, fontWeight: 900, color: "#f8fafc", fontFamily: "'JetBrains Mono',monospace", lineHeight: 1 }}>{game.away.score}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
              {game.away.logo && <img src={game.away.logo} alt={awayCode} style={{ width: 36, height: 36 }} onError={e => { e.target.style.display = 'none' }} />}
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: aC, fontFamily: "'JetBrains Mono',monospace" }}>{awayCode}</div>
                <div style={{ fontSize: 9, color: "#64748b" }}>{game.away.name}</div>
              </div>
            </div>
          </div>
          {game.arena && <div style={{ textAlign: "center", marginTop: 5, fontSize: 10, color: "#334155", fontFamily: "'JetBrains Mono',monospace" }}>{game.arena}{game.attendance ? ` · ${game.attendance.toLocaleString()} åskådare` : ""}</div>}
        </div>

        {/* Filters */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10, justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            <Pill active={period === 0} onClick={() => setPeriod(0)}>Alla</Pill>
            {periods.map(p => <Pill key={p} active={period === p} onClick={() => setPeriod(p)}>P{p}</Pill>)}
            {ppWindows.length > 0 && <>
              <div style={{ width: 1, background: "rgba(100,116,139,0.2)", margin: "0 4px" }} />
              <Pill active={ppFilter === "pp_home"} onClick={() => setPpFilter(ppFilter === "pp_home" ? "all" : "pp_home")} color={hC} small>PP {homeCode}</Pill>
              <Pill active={ppFilter === "pp_away"} onClick={() => setPpFilter(ppFilter === "pp_away" ? "all" : "pp_away")} color={aC} small>PP {awayCode}</Pill>
            </>}
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <Pill active={team === "all"} onClick={() => setTeam("all")}>Båda</Pill>
            <Pill active={team === "home"} onClick={() => setTeam("home")} color={hC}>{homeCode}</Pill>
            <Pill active={team === "away"} onClick={() => setTeam("away")} color={aC}>{awayCode}</Pill>
          </div>
        </div>

        {/* Shot map */}
        <div style={{ background: "linear-gradient(180deg,#111827,#0d1117)", borderRadius: 14, border: "1px solid rgba(100,116,139,0.12)", padding: "10px 6px 6px", marginBottom: 12 }}>
          <FullRink shots={filtered} hovered={hovered} onHover={setHovered} onLeave={() => setHovered(null)} homeCode={homeCode} awayCode={awayCode} homeLogo={game.home.logo} awayLogo={game.away.logo} />
          <div style={{ display: "flex", gap: 12, justifyContent: "center", paddingTop: 6, paddingBottom: 4, fontSize: 10, color: "#64748b", fontFamily: "'JetBrains Mono',monospace" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <svg width="14" height="14"><circle cx="7" cy="7" r="5" fill={hC} stroke="#fff" strokeWidth="2" /><text x="7" y="10" textAnchor="middle" fontSize="6" fill="#fff" fontWeight="900">★</text></svg>Mål
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <svg width="14" height="14"><circle cx="7" cy="7" r="4" fill={hC} fillOpacity="0.65" stroke="rgba(255,255,255,0.35)" strokeWidth="1" /></svg>Räddning
            </span>
          </div>
        </div>

        {/* Stats */}
        <div style={{ background: "linear-gradient(180deg,#111827,#0d1117)", borderRadius: 14, border: "1px solid rgba(100,116,139,0.12)", padding: "16px 20px", marginBottom: 12 }}>
          <div style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", color: "#475569", textTransform: "uppercase", letterSpacing: 2, marginBottom: 12 }}>Matchstatistik</div>
          <StatBar label="Mål" home={hs.goals} away={as_.goals} hc={hC} ac={aC} />
          <StatBar label="Räddningar" home={as_.saves} away={hs.saves} hc={hC} ac={aC} />
          <StatBar label="Skott på mål" home={hs.onGoal} away={as_.onGoal} hc={hC} ac={aC} />
          <StatBar label="Blockerade" home={hs.blocked} away={as_.blocked} hc={hC} ac={aC} />
          <StatBar label="Utanför" home={hs.missed} away={as_.missed} hc={hC} ac={aC} />
          <StatBar label="Stolpe" home={hs.posts} away={as_.posts} hc={hC} ac={aC} />
        </div>

        {/* Goals */}
        <div style={{ background: "linear-gradient(180deg,#111827,#0d1117)", borderRadius: 14, border: "1px solid rgba(100,116,139,0.12)", padding: "16px 20px" }}>
          <div style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", color: "#475569", textTransform: "uppercase", letterSpacing: 2, marginBottom: 10 }}>Mål</div>
          {goals.sort((a, b) => a.period - b.period || a.time.localeCompare(b.time)).map(g => {
            const c = g.place === "home" ? hC : aC;
            const logo = g.place === "home" ? game.home.logo : game.away.logo;
            let aStr = "";
            if (g.a1n && g.a2n) aStr = `(${g.a1n}, ${g.a2n})`;
            else if (g.a1n) aStr = `(${g.a1n})`;
            return (
              <div key={g.eventId} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "7px 0", borderBottom: "1px solid rgba(100,116,139,0.08)" }}>
                <div style={{ display: "flex", gap: 6, minWidth: 68, flexShrink: 0 }}>
                  <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", color: "#475569", width: 20 }}>P{g.period}</span>
                  <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono',monospace", color: "#64748b" }}>{g.time}</span>
                </div>
                {logo ? <img src={logo} alt="" style={{ width: 16, height: 16, flexShrink: 0, marginTop: 1 }} onError={e => { e.target.style.display = 'none' }} /> : <div style={{ width: 8, height: 8, borderRadius: "50%", background: c, flexShrink: 0, marginTop: 4 }} />}
                <div>
                  <div style={{ fontSize: 12, color: "#e2e8f0", fontWeight: 600 }}>
                    {g.hg}–{g.ag} #{g.p} {g.fn} {g.ln}
                    {g.st !== "EQ" && <span style={{ marginLeft: 6, fontSize: 9, padding: "1px 5px", borderRadius: 3, background: "rgba(239,68,68,0.15)", color: "#f87171", fontFamily: "'JetBrains Mono',monospace" }}>{g.st}</span>}
                  </div>
                  {aStr && <div style={{ fontSize: 10, color: "#64748b", marginTop: 1 }}>{aStr}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800;900&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
      `}</style>
    </div>
  );
}
