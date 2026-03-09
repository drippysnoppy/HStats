// ═══════════════════════════════════════════════════════════════════════════
// shl-data-transformer.js
//
// Transforms raw SHL play-by-play API data into a clean format
// for the SHLShotMap component.
//
// Usage:
//   import { transformGameData } from './shl-data-transformer';
//   const data = transformGameData(rawPlayByPlay, rawGameInfo);
//   <SHLShotMap data={data} />
// ═══════════════════════════════════════════════════════════════════════════

// ─── goalSection mapping ─────────────────────────────────────────────────
// -3 = miss (utanför)
// -1 = post/crossbar (stolpe/ribba)
//  0 = blocked (blockerad av utespelare)
//  1-6 = save by goalie (räddning, different zones)
//  9, 10 = goal area (but ONLY type="goal" events are actual goals)

function shotResult(goalSection, eventType) {
  if (eventType === "goal") return "goal";
  if (goalSection === -3) return "miss";
  if (goalSection === -1) return "post";
  if (goalSection === 0) return "blocked";
  return "save"; // goalSection 1-6, 9, 10 on shot type = save/on-target
}

// ─── Time helpers ────────────────────────────────────────────────────────
function timeToSec(timeStr) {
  const [m, s] = timeStr.split(":");
  return parseInt(m) * 60 + parseInt(s);
}

// ─── Calculate PP windows from penalties ─────────────────────────────────
function calculatePPWindows(penalties) {
  return penalties.map((p) => {
    const startSec = timeToSec(p.time);
    const endSec = Math.min(startSec + p.minutes * 60, 20 * 60);
    const ppTeam =
      p.eventTeam.teamCode === p.homeTeamCode
        ? p.awayTeamCode
        : p.homeTeamCode;
    return {
      period: p.period,
      startSec,
      endSec,
      ppTeam,
      penaltyTeam: p.eventTeam.teamCode,
      player: `#${p.player?.jerseyToday || ""} ${p.player?.familyName || ""}`,
      offence: p.offence,
    };
  });
}

function isInPP(period, timeStr, team, ppWindows) {
  const sec = timeToSec(timeStr);
  return ppWindows.some(
    (w) => w.period === period && sec >= w.startSec && sec <= w.endSec && w.ppTeam === team
  );
}

// ─── Transform shot/goal event ───────────────────────────────────────────
function transformEvent(raw, homeTeamCode, awayTeamCode) {
  const player = raw.player || {};
  const team = raw.eventTeam || {};
  const teamCode = team.teamCode || team.teamId || "";

  const base = {
    eventId: raw.eventId,
    period: raw.period,
    time: raw.time,
    type: raw.type,
    et: teamCode,
    place: teamCode === homeTeamCode ? "home" : "away",
    p: player.jerseyToday || "",
    fn: player.firstName || "",
    ln: player.familyName || "",
    x: raw.locationX || 0,
    y: raw.locationY || 0,
    gs: raw.goalSection ?? 0,
    result: shotResult(raw.goalSection, raw.type),
  };

  if (raw.type === "goal") {
    const assists = raw.assists || {};
    base.hg = raw.homeGoals ?? 0;
    base.ag = raw.awayGoals ?? 0;
    base.st = raw.goalStatus || "EQ";
    if (assists.first) {
      base.a1j = assists.first.jerseyToday || "";
      base.a1n = assists.first.familyName || "";
    }
    if (assists.second) {
      base.a2j = assists.second.jerseyToday || "";
      base.a2n = assists.second.familyName || "";
    }
  }

  return base;
}

// ─── Transform penalty event ─────────────────────────────────────────────
function transformPenalty(raw, homeTeamCode, awayTeamCode) {
  const player = raw.player || {};
  const variant = raw.variant || {};
  return {
    period: raw.period,
    time: raw.time,
    eventTeam: {
      teamCode: raw.eventTeam?.teamCode || "",
    },
    homeTeamCode,
    awayTeamCode,
    player: {
      jerseyToday: player.jerseyToday || "",
      familyName: player.familyName || "",
    },
    offence: raw.offence || "",
    minutes: parseInt(variant.minorTime || "2"),
  };
}

// ─── Calculate stats ─────────────────────────────────────────────────────
function calculateStats(events, teamCode) {
  const teamEvents = events.filter((e) => e.et === teamCode);
  const goals = teamEvents.filter((e) => e.type === "goal").length;
  const onGoalShots = teamEvents.filter(
    (e) => e.type === "shot" && e.gs >= 1
  ).length;
  const blocked = teamEvents.filter(
    (e) => e.type === "shot" && e.gs === 0
  ).length;
  const missed = teamEvents.filter((e) => e.gs === -3).length;
  const posts = teamEvents.filter((e) => e.gs === -1).length;

  return {
    goals,
    saves: onGoalShots, // shots on goal that were saved
    onGoal: onGoalShots + goals, // total shots on goal
    blocked,
    missed,
    posts,
    total: teamEvents.length,
  };
}

// ─── Main transform function ─────────────────────────────────────────────
export function transformGameData(rawPlayByPlay, rawGameInfo) {
  // rawPlayByPlay is an array of event objects
  // rawGameInfo is the game-info response (optional, for logos etc)
  const events = Array.isArray(rawPlayByPlay) ? rawPlayByPlay : [];

  // Determine teams from first event with team info
  const firstWithTeam = events.find(
    (e) => e.homeTeam?.teamCode && e.awayTeam?.teamCode
  );
  const homeTeamCode = firstWithTeam?.homeTeam?.teamCode || 
    rawGameInfo?.homeTeam?.names?.code || "HOME";
  const awayTeamCode = firstWithTeam?.awayTeam?.teamCode || 
    rawGameInfo?.awayTeam?.names?.code || "AWAY";

  // Get latest score from the last event
  const lastEvent = events[0]; // events are sorted newest first
  const homeScore = lastEvent?.homeTeam?.score ?? rawGameInfo?.homeTeam?.score ?? 0;
  const awayScore = lastEvent?.awayTeam?.score ?? rawGameInfo?.awayTeam?.score ?? 0;

  // Game state
  const gameState = lastEvent?.gameState || rawGameInfo?.gameInfo?.state || "unknown";
  const isLive = gameState === "Playing" || gameState === "Intermission";
  const isEnded = gameState === "GameEnded" || gameState === "post_game";

  // Extract and transform different event types
  const shotEvents = events
    .filter((e) => e.type === "shot" || e.type === "goal")
    .map((e) => transformEvent(e, homeTeamCode, awayTeamCode))
    .sort((a, b) => a.period - b.period || a.time.localeCompare(b.time));

  const penaltyEvents = events
    .filter((e) => e.type === "penalty")
    .map((e) => transformPenalty(e, homeTeamCode, awayTeamCode));

  const ppWindows = calculatePPWindows(penaltyEvents);

  // Tag events with PP info
  const taggedEvents = shotEvents.map((e) => ({
    ...e,
    isHomePP: isInPP(e.period, e.time, homeTeamCode, ppWindows),
    isAwayPP: isInPP(e.period, e.time, awayTeamCode, ppWindows),
  }));

  // Stats
  const homeStats = calculateStats(taggedEvents, homeTeamCode);
  const awayStats = calculateStats(taggedEvents, awayTeamCode);

  // Build game info
  const game = {
    gameUuid: lastEvent?.gameUuid || rawGameInfo?.gameInfo?.gameUuid || "",
    home: {
      code: homeTeamCode,
      name: rawGameInfo?.homeTeam?.names?.long || 
        firstWithTeam?.homeTeam?.teamName || homeTeamCode,
      score: homeScore,
      logo: rawGameInfo?.homeTeam?.icon || null,
    },
    away: {
      code: awayTeamCode,
      name: rawGameInfo?.awayTeam?.names?.long ||
        firstWithTeam?.awayTeam?.teamName || awayTeamCode,
      score: awayScore,
      logo: rawGameInfo?.awayTeam?.icon || null,
    },
    arena: lastEvent?.arena || rawGameInfo?.gameInfo?.arenaName || "",
    attendance: lastEvent?.attendance || 0,
    date: (lastEvent?.startDateAndTime || rawGameInfo?.gameInfo?.startDateTime || "").slice(0, 10),
    round: lastEvent?.round || 0,
    gameType: lastEvent?.gameType || rawGameInfo?.gameInfo?.seriesCode || "",
    isLive,
    isEnded,
    gameState,
  };

  return {
    game,
    events: taggedEvents,
    goals: taggedEvents.filter((e) => e.type === "goal"),
    penalties: penaltyEvents,
    ppWindows,
    homeStats,
    awayStats,
  };
}

// ─── Team colors (SHL 2024/25) ───────────────────────────────────────────
export const SHL_TEAM_COLORS = {
  LIF:  { primary: "#0074D9", secondary: "#fff", name: "Leksand" },
  HV71: { primary: "#e8c845", secondary: "#1a1a2e", name: "HV71" },
  FBK:  { primary: "#00843D", secondary: "#FFD700", name: "Färjestad" },
  FHC:  { primary: "#C8102E", secondary: "#fff", name: "Frölunda" },
  DIF:  { primary: "#00205B", secondary: "#C8102E", name: "Djurgården" },
  LHF:  { primary: "#003DA5", secondary: "#FFD700", name: "Linköping" },
  MIF:  { primary: "#CE1141", secondary: "#fff", name: "Malmö" },
  RBK:  { primary: "#CE0037", secondary: "#fff", name: "Rögle" },
  SAIK: { primary: "#FFD700", secondary: "#000", name: "Skellefteå" },
  VLH:  { primary: "#006847", secondary: "#FFD700", name: "Växjö" },
  OHK:  { primary: "#E4002B", secondary: "#000", name: "Örebro" },
  TIK:  { primary: "#CE1141", secondary: "#000", name: "Timrå" },
  BIF:  { primary: "#FECC00", secondary: "#000", name: "Brynäs" },
  LHC:  { primary: "#002855", secondary: "#F2A900", name: "Luleå" },
};
