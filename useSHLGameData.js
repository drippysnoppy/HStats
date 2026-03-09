// ═══════════════════════════════════════════════════════════════════════════
// useSHLGameData.js — React hook for fetching + polling SHL game data
//
// Usage:
//   const { data, loading, error, refresh } = useSHLGameData("zhf0ci62la");
//   if (data) <SHLShotMap data={data} />
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useRef } from "react";
import { transformGameData } from "./shl-data-transformer";

const POLL_INTERVAL_LIVE = 30_000; // 30s when game is live
const POLL_INTERVAL_ENDED = 0; // no polling when game ended

export function useSHLGameData(gameUuid, { autoRefresh = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const fetchData = useCallback(async () => {
    if (!gameUuid) return;

    try {
      const res = await fetch(`/api/shl/play-by-play/${gameUuid}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const raw = await res.json();
      const transformed = transformGameData(raw.playByPlay, raw.gameInfo);
      setData(transformed);
      setError(null);

      return transformed;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [gameUuid]);

  // Initial fetch
  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  // Auto-polling for live games
  useEffect(() => {
    if (!autoRefresh || !data) return;

    // Clear existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (data.game.isLive) {
      intervalRef.current = setInterval(fetchData, POLL_INTERVAL_LIVE);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [data?.game?.isLive, autoRefresh, fetchData]);

  return { data, loading, error, refresh: fetchData };
}
