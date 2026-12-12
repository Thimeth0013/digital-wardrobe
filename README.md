# digital-wardrobe

A private, mobile-first digital wardrobe: upload photos of your clothes, let AI tag them, and get weather-aware outfit suggestions. The full product spec and build plan are in `Digital Wardrobe Spec and Claude Code Implementation Guide.md`.

## Setup

1. Node 22 or later.
2. `npm install`
3. `cp .env.example .env.local` and fill in the values. `.env.local` is gitignored; `.env.example` stays blank.
4. `npm run dev`, then open http://localhost:3000. `http://localhost:3000/api/health` confirms the MongoDB connection.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run `tsc` |

On Linux, if `npm run dev` logs `ENOSPC: System limit for number of file watchers reached`, raise the inotify limit:

```bash
echo fs.inotify.max_user_watches=524288 | sudo tee /etc/sysctl.d/60-inotify.conf && sudo sysctl --system
```
