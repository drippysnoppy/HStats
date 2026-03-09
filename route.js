// ═══════════════════════════════════════════════════════════════════════════
// Next.js API Route: /api/shl/play-by-play/[gameUuid]
// Proxies SHL play-by-play data to avoid CORS issues.
// Also fetches game-info for team logos and metadata.
//
// Usage: GET /api/shl/play-by-play/zhf0ci62la
// Returns: { gameInfo, events, penalties, goals, ... }
// ═══════════════════════════════════════════════════════════════════════════

const SHL_BASE = "https://www.shl.se/api";

export async function GET(request, { params }) {
  const { gameUuid } = await params;

  if (!gameUuid || gameUuid.length < 5) {
    return Response.json({ error: "Invalid gameUuid" }, { status: 400 });
  }

  try {
    // Fetch both endpoints in parallel
    const [playByPlayRes, gameInfoRes] = await Promise.all([
      fetch(`${SHL_BASE}/gameday/play-by-play/${gameUuid}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 30 }, // Cache 30s for live games
      }),
      fetch(`${SHL_BASE}/sports-v2/game-info/${gameUuid}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 }, // Cache 5min (rarely changes)
      }),
    ]);

    if (!playByPlayRes.ok) {
      return Response.json(
        { error: `SHL API error: ${playByPlayRes.status}` },
        { status: playByPlayRes.status }
      );
    }

    const playByPlay = await playByPlayRes.json();
    const gameInfo = gameInfoRes.ok ? await gameInfoRes.json() : null;

    return Response.json({
      playByPlay,
      gameInfo,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("SHL proxy error:", err);
    return Response.json(
      { error: "Failed to fetch from SHL", details: err.message },
      { status: 502 }
    );
  }
}
