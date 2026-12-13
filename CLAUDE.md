# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Source of truth

`Digital Wardrobe Spec and Claude Code Implementation Guide.md` (the spec) defines the product, data model, AI pipeline, API routes, UI and a phased build plan (Phase 0 to 8). Part A (spec) wins over Part B (plan) when they conflict, and the "Owner decisions since v1" section at the top of Part A wins over the rest of the spec. Read the relevant spec section before starting a phase or touching the data model, outfit engine or AI pipeline; each phase lists acceptance checks that define done. `git log` shows which phases have landed.

The app is a private, mobile-first digital wardrobe for one family, used unaided by non-technical relatives. Gemini reads each photo once; everything afterwards runs on stored structured data.

## Next.js version

@AGENTS.md

This is Next.js 16 with Cache Components on (`next.config.ts`). Route handlers take no `runtime` or `dynamic` exports; Node is the only runtime. A GET handler that touches the DB or other uncached I/O calls `await connection()` first so it never prerenders at build. Long AI routes set `export const maxDuration = 60`. The spec predates this and still mentions `runtime = 'nodejs'`; follow this section instead.

## Commands

- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`
- `npm test`: Vitest unit tests (`src/**/*.test.ts`)
- `npx vitest run <file>`: one test file; add `-t "<test name>"` for a single test
- `npm run test:integration`: `*.integration.test.ts` against the real MongoDB and Cloudinary in `.env.local`, using throwaway `itest…` user ids and cleaning up. Run it after touching `src/lib/db/*` or `src/lib/images/storage.ts`. Tests that call Gemini are skipped unless `RUN_AI_TESTS=1`.
- `npm run eval:tagging`: tagging accuracy against `eval/photos/` + `eval/truth.json` (gitignored; format in the script header). `npm run eval:export -- --email <google email>` builds that set from the owner's reviewed photos: confirmed tags, after corrections, become the truth. Scripts run with `tsx --conditions=react-server` so `server-only` imports resolve.
- `GET /api/health` pings MongoDB (needs `MONGODB_URI` in `.env.local`)

## Ground rules

- Work one phase at a time. Finish it, run its acceptance checks, commit, then continue.
- TypeScript strict. zod schemas are the source of truth; derive types from them.
- Enums and the fabric table live only in `src/lib/wardrobe/`. Never duplicate value lists, including in the Gemini schema and the UI chips.
- All database access goes through `src/lib/db/*` functions that require `userId`. No raw collection access in route handlers.
- `finalizeItem` is the only place that computes warmth, breathability and `compactLine`.
- Outfit generation and scoring are pure functions with unit tests. The LLM only picks from pre-built candidates.
- Do not add shoes, accessories, friends or shopping features. Do not add dependencies beyond section 2 without a clear reason.
- Check layouts at 390px width. Use shadcn/ui components and chips; avoid free-text inputs.
- If credentials for R2, Gemini, Google or MongoDB are missing, stop and ask rather than mocking silently. Mocks are fine for tests only.
- Ask the human before changing the data model or the enums.

## Architecture

Every route handler is wrapped in `withApi(...)` (`src/lib/api/errors.ts`), starts with `const userId = await requireUserId()`, and passes `userId` into `src/lib/db/*`, `src/lib/ai/*` and `src/lib/images/*`. A client-sent userId is never trusted. Inside a handler, `throw new ApiError(code, message, status)` for any expected failure; `withApi` turns it into the shared error shape and hides unexpected errors behind a 500.

`src/proxy.ts` (Next 16's replacement for `middleware.ts`) is the first auth gate: signed-out page requests redirect to `/login?callbackUrl=...`, and signed-out `/api/*` requests get a 401 JSON response. Its rules live as pure functions in `src/lib/access.ts`. Enum lists in `src/lib/wardrobe/enums.ts` feed the zod schemas, which in turn generate the Gemini `responseSchema` and drive the UI chips. The plain-word chip labels (`LABELS`) live there too.

`finalizeItem` takes the chosen attributes and derives `group`, `warmth`, `breathability` and `compactLine`. It also drops fields that don't apply: sleeve outside top/outer/onepiece, length outside bottom/onepiece, and a secondary colour equal to the main one. `src/lib/db/items.ts` runs it on every insert and update; in `updateItem`, `null` clears an attribute and a changed tag sets `ai.edited`.

Two server flows carry the app:

- **Upload**, `POST /api/photos` (spec 5.1), implemented in `src/lib/photos/ingest-photo.ts`. The client compresses (max 1600px JPEG, HEIC converted, under about 4 MB, one photo per request, 3 in parallel). The server stores the original in Cloudinary, makes one Gemini structured-output call that returns every garment with a `box_2d`, validates with zod, drops boxes under 2% of the image, and re-sorts by box centre. It then runs `sharp(buffer).rotate()` before cropping with 4% padding, uploads an 800px webp plus a 300px thumb, runs `finalizeItem`, and inserts the items as `status: draft`. Review flips drafts to `active`. On failure it retries once after 2 s, then returns an empty list with an `emptyReason` (`none_found`, `ai_busy` or `ai_quota`) and stores nothing. Gemini's answer is cleaned in `src/lib/ai/tagging.ts`: items with bad tags are dropped, a malformed box keeps the item with the whole photo, and a box under 2% is dropped as noise.
- **Plan**, `POST /api/plans` (`src/lib/outfits/plan-service.ts`; see the spec's owner decisions). Each day has weather chips (band plus rainy and humid), an occasion and an outfit count.
  - `buildDayCandidates` (`generate.ts`, pure) applies the band rules (`bands.ts`), the occasion filter (relaxed when too few pieces match) and scoring (`score.ts`). It keeps every combination plus a diverse top 12 to show.
  - `compactPlan` numbers the shown candidates across the whole plan (`#n T:... + B:...`). `pickOutfits` (`src/lib/ai/pick-outfits.ts`) makes one Gemini call within a 40 s budget, retrying once if it fails fast.
  - `assemblePlan` (`plan.ts`, pure) validates the picks: each one must come from its own day, and no top or full piece repeats. It fills the gaps, with a -2 penalty per repeated bottom or outer layer, and falls back to `templateReason`.
  - Swap (`swapOutfit`) costs one unit of the daily "suggestions" allowance. While that lasts, one Gemini call (`pickReplacement`, 30 s budget) picks from the diverse top 12 fresh options, given the day, the outfit being replaced, the rest of the plan and the person's wishes (`compactSwap`). The pick is validated, and it falls back to the top-scored option. It never returns an outfit already in the plan. Order: fresh, then cycling through ones swapped away earlier, then reusing a top (marked `repeated`); a 409 only when nothing else exists. "Wear this" is code-only. Plan action errors render on the tapped card. Plans are stored in `outfitPlans` (`src/lib/db/plans.ts`) along with the optional `wishes` text, which `compactPlan` passes to the AI as "Their ideas: …".
  - `slotOf()` maps groups to top/bottom/outer/full. In the "other" group, a kurta is a top, a sarong is a bottom, and a saree or traditional piece is full.

## Gotchas

- Gemini `box_2d` is `[ymin, xmin, ymax, xmax]` on a 0-1000 scale. Swapping the axes is the most likely crop bug, so convert it once to the named-key `Box` (`{ ymin, xmin, ymax, xmax }`), which `sourceBox` stores too. `crop.test.ts` checks real pixels on a non-square image.
- Model ids come from `GEMINI_TEXT_MODEL` and `GEMINI_IMAGE_MODEL`. Check current model ids, SDK APIs and library versions against live docs before pinning.
- The text model is `gemini-3.8-flash` on Gemini's free tier, which allows roughly 5 requests a minute and 20 a day (check AI Studio for the real numbers). A 429 becomes `AiQuotaError`, which is never retried, refunds the user's daily photo count, and tells the user. One tagging call takes about 20-25 s. Tagging keeps the model's default thinking, because `ThinkingLevel.LOW` misread garments.
- AI preview images (Phase 7) are deferred by the owner: `GEMINI_IMAGE_MODEL` stays empty and the collage is the only preview.
- Images live in Cloudinary (free tier) under public id `u/{userId}/{uuid}`, never in MongoDB. `sharp` does all cropping and resizing before upload, so Cloudinary transformation credits stay unspent. Delivery URLs are public. Items store only URLs; `deleteImage(userId, url)` recovers the public id from the URL and refuses ids outside the user's prefix. Logs carry no image bytes.
- HEIC is deliberately unsupported for now (owner's call): `compressPhoto` rejects it with a friendly message.
- Vitest aliases `server-only` to an empty module, so server code can be unit-tested.
- Daily caps per user, in the `usage` collection: 100 photos, 100 suggestions, 5 AI preview images. A generated preview is saved once to `previewImageUrl` and reused.
- Auth.js v5 (`next-auth@5` beta) in `src/lib/auth.ts`, JWT sessions, MongoDB adapter for users/accounts. `session.user.id` is the `users._id` string. `ALLOWED_EMAILS` and Google's `email_verified` are checked in the `signIn` callback. Only `/login` and `/api/auth/*` are public.
- `@auth/mongodb-adapter` declares a `mongodb@^6` peer, but v6 carries critical advisories, so `package.json` `overrides` makes the adapter share the app's `mongodb@7`. Keep the override until the adapter supports v7.
- Pages that read the session (`auth()`) or the URL must do it inside `<Suspense>`, as Cache Components requires. Call `await connection()` before `auth()` in a component: Auth.js uses `crypto.getRandomValues()`, which Next flags during prerender, and that shows up only in the dev overlay, not in `next build`.
- Buttons for primary actions use `size="xl"` (56px), a size added to the shadcn Button for the tap-target rule.
- Loading and motion: use `Spinner`, `IndeterminateBar` and `Skeleton` (`src/components/spinner.tsx`), never plain "Loading…" text. Long AI waits show `AiWorking` (floating garments plus a status line that changes every 3.2 s). Motion is CSS only: `tw-animate-css` `animate-in` utilities, plus the `indeterminate`/`shimmer`/`float` keyframes in `globals.css`. Re-key an element to replay its entrance (review card per item, outfit card per key, add-by-hand step per step and direction). The global reduced-motion rule collapses every animation to one instant iteration.
- Destructive actions (remove an item, delete a plan, sign out, "This isn't clothing") use `variant="destructive"`, a soft red pill. Anything deleted for good goes through `ConfirmDialog` (`src/components/confirm-dialog.tsx`), whose confirm button is also `variant="destructive"`. Its backdrop uses `forceRender` so it still blurs when opened from inside a sheet.
- Theme: Light / Dark / System is saved in localStorage (`src/lib/theme.ts`). An inline `THEME_SCRIPT` in the root layout sets `.dark` on `<html>` before paint. Use tokens only (`bg-primary`, `text-primary-foreground`, `bg-card`, `bg-secondary`, `text-foreground`); never hardcode black or white, because pills invert in dark mode. Tiles mix the item colour into `var(--card)` with `color-mix`.
- Visual system: tokens live in `src/app/globals.css`: canvas `#edede9`, white `card`, `secondary` for inset tiles and unselected chips, and black `primary` pills, all with dark-mode values under `.dark`. The font is Manrope, with Instrument Serif (Google Fonts via `next/font` in the root layout, utility `font-script`) for large headings only. It has a single weight, so keep serif headings `font-normal` with no synthetic bold. Free trial display fonts were rejected because their punctuation was missing or watermarked. Scrollbars are hidden globally, and `body` uses `overflow-x: clip`. The tab bar has one sliding highlight. The login page is `welcome.tsx`: one fixed layout that steps through two intro screens, then sign-in (shown once per device via localStorage). Next or a left/right swipe changes step without moving the page (`touch-pan-y`, pointer events). Skip, the dots and the bottom button never move; the photos and words are re-keyed per step so they animate in. Intro photos are pre-sized WebP in `public/intro/`. Large surfaces use radius 28px (cards and sheets), with 20px for inner tiles. The item's own colour, as a tint behind its `GarmentTile`, is the only colourful element. Keep everything else monochrome.
- Item display: render every item tile through `GarmentTile` (a client component). It shows the icon, or the crop when the per-device "Show real photos" preference is on (`useShowPhotos()` in `src/lib/preferences.ts`) and the item has a photo. Use `itemName()`/`itemDetail()` (`src/lib/wardrobe/describe.ts`) for text. Review cards always show the crop (`ItemImage`).
- Exact colours: manual picks come from `PALETTE` (`src/lib/wardrobe/palette.ts`), which has 5 short families and declares each shade's `base` named colour. A pick sends `{ colorHex, color: base }`, and `finalizeItem` re-derives `color` via `nearestColor()` (`colors.ts`, which anchors every palette shade). `colorLabel()` names an item by its shade ("Brick"). There is no Plain/Mixed switch: people tap one to four shades and confirm with a button. More than one shade sends `accentHexes` (1-3 extra hexes). `finalizeItem` sets `secondaryColor` from the first one, and icons draw the colours as diagonal bands. The UI never offers `multi`; only the AI uses it. Keep families at 7 shades or fewer; a test enforces this.
- UI state: TanStack Query hooks in `src/hooks/use-items.ts` share the `["items", statuses]` cache. Edits are optimistic and every mutation invalidates `["items"]`. `src/components/item-fields.tsx` holds the editors. `ItemEditor` shows tappable detail rows, each opening one `FieldPicker`, and is used by the review card ("Fix it"), the wardrobe sheet and the add summary. `TypePicker`/`KindTiles` handle group first, then kind. `ColourPicker` shows one colour family at a time; `pinFooter` keeps its confirm card at the bottom in full-screen steps. "Add by hand" (`manual-add-sheet.tsx`) shows one question per screen and auto-advances. Key editors by item id so local state doesn't leak between items.
- Wardrobe filters (`wardrobe-filters.tsx`) show All plus only the groups that hold items. Long-pressing a group, or tapping it again once selected, slides in a row of that group's owned kinds. Card text is clamped (name 2 lines, detail 1 line), so every card is the same size. There is no laundry toggle in the UI (owner removed it); `laundry` stays in the enums.
- "Use whole photo" is `PATCH /api/items/:id { useWholePhoto: true }`. It re-crops from `sourcePhotoUrl` and drops `sourceBox`. Deleting an item removes its crops; the shared source photo goes only with the last item that uses it.
- Next 16 keeps visited pages mounted but hidden, so browser tests must target visible, named elements (the grid is `list` "Your clothes"; the tab bar is also a `ul.grid`).
- API errors use the shape `{ error: { code, message } }`, with messages in plain words.
- Copy (owner's rule): short and plain. Say what it is, with no adjectives, no filler and no "Please", e.g. "Plan not found.", "Photo is too big.", "Swipe a plan left to delete it." Read every new string against this.
- Plan cards in "Your plans" use `SwipeToDelete`: tap opens the plan; swiping left past the Delete label (96px) opens the delete confirmation straight away, with no hold and no half-open state.
- UI: tap targets 48px or more, base font 16px or more, and keyboard input only for place search (spec section 8).
- Environment variables are listed in spec section 10. `.env.example` is the committed template with blank values; real values go only in `.env.local`. `MONGODB_URI` must name the database in its path (`/wardrobe`), because `getDb()` uses the URI's database.
