# SHL Shot Map

Real-time shot map visualization for SHL (Swedish Hockey League) games.

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  SHL.se API │────▶│  Backend Proxy    │────▶│  Data Transformer│
│  (play-by-  │     │  /api/shl/play-   │     │  shl-data-       │
│   play)     │     │  by-play/[uuid]   │     │  transformer.js  │
└─────────────┘     └──────────────────┘     └────────┬────────┘
                                                       │
                                                       ▼
                                              ┌─────────────────┐
                                              │  SHLShotMap.jsx  │
                                              │  (React component│
                                              │   renders rink)  │
                                              └─────────────────┘
```

## File Structure

```
shl-shotmap/
├── api/shl/play-by-play/[gameUuid]/
│   └── route.js              # Next.js API proxy (fetches from shl.se)
├── lib/
│   ├── shl-data-transformer.js   # ETL: raw API → clean data for component
│   └── useSHLGameData.js         # React hook: fetch + poll + transform
├── components/
│   └── SHLShotMap.jsx            # Reusable shot map component
├── app/game/[gameUuid]/
│   └── page.jsx                  # Example page using the component
└── README.md
```

## Setup

### 1. Copy files to your Next.js project

```bash
# Copy into your existing project
cp -r shl-shotmap/api/ your-project/app/api/
cp -r shl-shotmap/lib/ your-project/lib/  # or src/lib/
cp -r shl-shotmap/components/ your-project/components/
```

### 2. Use the component

```jsx
// Anywhere in your app:
import SHLShotMap from '@/components/SHLShotMap';
import { useSHLGameData } from '@/lib/useSHLGameData';

function GamePage({ gameUuid }) {
  const { data, loading, error } = useSHLGameData(gameUuid);
  if (loading) return <div>Loading...</div>;
  return <SHLShotMap data={data} />;
}
```

### 3. Or use the example page

Visit `/game/zhf0ci62la` to see the Leksand 4-3 HV71 game.

## How to find gameUuid

1. Go to any game on shl.se (e.g. `shl.se/game-center/zhf0ci62la/...`)
2. The UUID is in the URL: `zhf0ci62la`
3. Or fetch today's games: `GET /api/shl/latest?date=YYYYMMDD`

## SHL API Endpoints (discovered)

| Endpoint | Description |
|----------|-------------|
| `/api/gameday/play-by-play/{uuid}` | All events (shots, goals, penalties, etc.) |
| `/api/sports-v2/game-info/{uuid}` | Game metadata (teams, logos, arena) |
| `latest.json?date=YYYYMMDD` | Today's games list |
| `/api/sports-v2/game-info/{uuid}` | Team logos via `.icon` field |

## Coordinate System

Based on InStat European rink (61m × 30m):

- **X**: `~20` (goal line) → `~260` (center ice). Offset by 20 in transformer.
- **Y**: `-120` → `+120` (lateral, 0 = center of rink width)
- All shots point toward the same goal in the API (half-rink coords)
- The component mirrors away team to the opposite side

## goalSection Values

| Value | Meaning | Shown on rink? |
|-------|---------|----------------|
| -3 | Miss (utanför) | No |
| -1 | Post/crossbar (stolpe) | No |
| 0 | Blocked (blockerad) | No |
| 1-6 | Save by goalie (räddning) | ✅ Yes |
| 9, 10 | Goal area (only `type=goal` = actual goal) | ✅ Yes |

## Statistics (matches SHL.se official numbers)

- **Skott på mål** = shots with `goalSection >= 1` + goals
- **Räddningar** = opponent's on-goal shots minus goals
- **Blockerade** = shots with `goalSection === 0`

## Live Games

The `useSHLGameData` hook automatically polls every 30 seconds when the game
state is "Playing" or "Intermission". It stops polling when the game ends.

## Adding New Team Colors

Edit `SHL_TEAM_COLORS` in `shl-data-transformer.js`:

```js
export const SHL_TEAM_COLORS = {
  LIF: { primary: "#0074D9", secondary: "#fff", name: "Leksand" },
  // Add more teams...
};
```

## Powerplay Filter

The component calculates PP windows from penalty events and tags each
shot/goal with `isHomePP` / `isAwayPP`. Users can filter to see only
shots during a specific team's powerplay.
