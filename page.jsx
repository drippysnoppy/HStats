// ═══════════════════════════════════════════════════════════════════════════
// Example Next.js page: /app/game/[gameUuid]/page.jsx
//
// Renders the shot map for any SHL game by UUID.
// URL examples:
//   /game/zhf0ci62la  (Leksand 4-3 HV71, 2026-03-07)
//   /game/abc123def   (any other game)
// ═══════════════════════════════════════════════════════════════════════════

"use client";

import SHLShotMap from "../../../components/SHLShotMap";
import { useSHLGameData } from "../../../lib/useSHLGameData";

export default function GamePage({ params }) {
  const { gameUuid } = params;
  const { data, loading, error, refresh } = useSHLGameData(gameUuid);

  if (loading) {
    return (
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        height: "100vh", background: "#080c14", color: "#64748b",
        fontFamily: "'JetBrains Mono', monospace",
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 24, marginBottom: 8, animation: "pulse 1.5s infinite" }}>⏳</div>
          <div>Laddar matchdata...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        height: "100vh", background: "#080c14", color: "#ef4444",
        fontFamily: "'JetBrains Mono', monospace",
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>⚠️</div>
          <div>Kunde inte hämta matchdata</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{error}</div>
          <button onClick={refresh} style={{
            marginTop: 12, padding: "8px 16px", background: "rgba(96,165,250,0.15)",
            border: "1px solid rgba(96,165,250,0.4)", borderRadius: 8,
            color: "#60a5fa", cursor: "pointer", fontSize: 12,
          }}>
            Försök igen
          </button>
        </div>
      </div>
    );
  }

  return <SHLShotMap data={data} />;
}
