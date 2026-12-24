# drop-walk

A walkable 3D online exhibition: student projects, partner stalls, live voting. Built with Next.js, React and three.js.

```
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint && npm run typecheck
```

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data/expo.ts` | All exhibition content. **Edit this to add or change stalls.** |
| `src/data/sponsors/` | Sponsor packs (colours, pictures, ads). Pick one with `event.sponsor` |
| `src/data/map.json` | Campus map: route, roads, buildings, trees |
| `src/app/` | Page, layout, styles and the `/api/votes` route |
| `src/components/` | React UI: welcome screen, HUD, stall profile, directory, leaderboard |
| `src/engine/` | The world: 3D view, map, crowd, mascots, votes, input. `index.ts` is its public API |
| `src/lib/ui-store.ts` | The only link from engine to React. Written on change, never per frame |

## Live votes

Connect Upstash for Redis in Vercel (Storage). It sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`; `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work. Without them the site runs in demo mode and keeps votes on each device.
