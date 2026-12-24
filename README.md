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
| `src/app/` | Page, layout, styles and the `/api/votes` and `/api/robowars` routes |
| `src/components/` | React UI: loading screen, HUD, stall profile, directory, leaderboard |
| `src/engine/` | The world: 3D view, map, crowd, mascots, votes, input. `index.ts` is its public API |
| `src/lib/ui-store.ts` | The only link from engine to React. Written on change, never per frame |

## Brands and the admin page

`/admin` manages sponsor brands: logo, colours, tagline, photos and the item on their stall.

- **Go live** puts a brand on the main page. `/for/<brand>` always shows one brand, so each sponsor can get their own link.
- Set `ADMIN_PASSWORD` (8 characters or more) in Vercel, then redeploy. Changing it signs everyone out.
- Brands and pictures are kept in the same Redis as the votes. Uploads are shrunk in the browser first.
- Red Bull has its own artwork in `src/data/sponsors/`. Ncell and BYD are starting points in `src/data/brands.ts` with approximate colours and no logo.

## Robo Wars

A stadium off the avenue. Walk through its gate, or tap the Robo Wars card, to go in. Pick a team and send gifts; every gift and every hit pulls the score bar.

- Matches run by themselves on the server clock (12 s intro, 75 s fight, 13 s result), so all visitors see the same fight. Rules are in `src/lib/robowars.ts`.
- Teams, gifts, prices and rewards are in `src/data/robowars.ts`. The teams are samples.
- Gifts cost coins earned in the expo. There are no payments.
- Gifts are shared through the same Redis as the votes. Without it they count on each device only.
- The arena itself is in `src/engine/arena/`; the doors in and out are in `src/engine/zone.ts`.

## Live votes

Connect Upstash for Redis in Vercel (Storage). It sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`; `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work. Without them the site runs in demo mode and keeps votes on each device.
