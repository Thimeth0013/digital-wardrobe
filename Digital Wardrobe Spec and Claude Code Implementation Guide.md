# Digital Wardrobe: Spec and Claude Code Implementation Guide

Personal project · MVP v1 · 12 Dec 2026 · Audience: the builder and Claude Code

## How to use this document

Part A defines what to build and why. Part B is the step-by-step plan for Claude Code. If they conflict, Part A wins. Model names, prices and library versions change quickly, so verify against current docs before pinning anything. Copy the 'Ground rules' section of Part B into `CLAUDE.md` at the repo root.

# Part A: Product and technical spec

## Owner decisions since v1 (12 Dec 2026)

These override anything below that disagrees.

- **Images** are stored in Cloudinary's free tier, not R2.
- **No weather or place lookups.** For an outing the user types where they're going (optional, free text, passed to the LLM as context) and picks the weather with chips: Hot, Warm, Mild or Cool. These map straight onto the heat bands in 5.3. Rainy and Humid were removed because they were confusing; the engine still accepts the flags, and they are always false from the UI. An optional "Any ideas?" line (up to 200 characters, for example "long sleeves in the morning") goes to the LLM as the person's wishes and is shown on the plan. Pills sit on a single line that scrolls sideways. There are no saved places, no Open-Meteo calls and no `/api/places` routes.
- **Multi-day outfit plans.** The Outfit screen asks how many days (1-7) and how many outfits per day (1-3). An Advanced toggle ("Set each day separately") sets the count, weather and occasion for each day. This replaces section 5.3's single suggestion, `POST /api/outfits/suggest` and the `outfits` collection:
  - Several outfits on one day are alternatives to choose from. There are no time-of-day slots, so the evening and afternoon colour rules are dropped.
  - A top or full piece (dress, jumpsuit, saree, kurta) is used once per plan. Bottoms and outer layers may repeat, at -2 per earlier use. When a tiny wardrobe runs out, the outfit repeats and is marked as repeated.
  - Code builds and scores candidates per day, and one LLM call picks for the whole plan (free-tier friendly). Code then validates and fills the picks. If the AI fails or takes over 40 s, top-scored outfits are used with templated reasons.
  - Plans are saved in the `outfitPlans` collection (days with settings, outfits with itemIds, reason, `wornAt`). "Wear this" sets `lastWornAt` on the items. "Swap" asks the AI to pick one replacement from the best fresh options, falling back to the top-scored one when the AI is unavailable. It never returns an outfit already in the plan. It tries a fresh option first, then outfits swapped away earlier (cycling), then reuses a top from elsewhere in the plan (marked as repeated). Only when nothing else exists does it say so, on the card.
  - API: `GET/POST /api/plans`, `GET/DELETE /api/plans/:id`, `POST /api/plans/:id/swap`, `POST /api/plans/:id/worn`.
- **The wardrobe shows no photos.** The wardrobe grid and the item detail show a name built from the tags (for example "Striped navy linen shirt") and a garment icon on a tint of the item's colour. Review cards still show the cropped photo, because that is how the AI's detection is checked.
- **Exact colours.** People pick a colour from short families: Black, white & grey; Earthy; Pastel; Bright; Dark. Each family has 6-7 shades, such as Beige, Camel, Brick, Turquoise or Maroon. People tap one shade for a plain piece, or up to 4 for a mixed one (the first is the main colour), then confirm. There is no Plain/Mixed switch. A pick stores exact hexes: `colorHex` for the main shade and `accentHexes` for the rest, and the first accent sets `secondaryColor`. `finalizeItem` sets `color` to the nearest named colour, so outfit matching is unchanged, and the item's name uses the shade's name ("Brick linen shirt"). There is no free colour wheel. AI-tagged items keep named colours until someone edits them.
- **Forms.** "Add by hand" asks one question per screen, in this order: what is it, which kind, sleeves or length, colour, pattern, fabric, occasions, then a summary. Detail rows follow the same order. Review shows a one-line summary with "Yes, that's right" and "Fix it". "Fix it" opens tappable detail rows, each with its own picker. The wardrobe filters add Dresses.
- **Intro and identity.** Before login there are two short intro screens (shown once per device). Big headings use Instrument Serif (Google Fonts, free, complete). Body text stays Manrope. The favicon is a white T-shirt on black.
- **Wardrobe filters** show only groups that have clothes. Long-pressing a group, or tapping it again once selected, slides the row to that group's kinds.
- **No laundry toggle.** The owner removed "Put in the wash". The `laundry` status stays in the enums, unused by the UI.
- **Home** (the Wardrobe tab) opens with a greeting that uses the phone's clock and the person's first name: "Good morning / afternoon / evening, Name", with their profile picture on the right. The picture opens the Profile page (sign out, appearance). There is no other header.
- **Dark mode.** Profile offers Light / Dark / System, saved per device.
- **Show real photos.** A Profile switch, saved per device and off by default. When it is on, items that came from a photo show their cropped photo instead of the icon in the wardrobe, the item sheet and outfit plans.
- **Visual style** follows the owner's references: a light cool canvas, white rounded cards, black pill buttons, black selected chips, a floating black tab bar and large headings in Manrope.
- **AI preview images** are deferred. The collage is the only preview for now.
- **Shopping ideas** (15 Dec 2026; replaces "no shopping features" for this one feature). A Shop tab lets someone pick 1-6 pieces from their wardrobe, optionally choose an occasion and write an "Any ideas?" line, and ask for clothes to buy that go with those pieces. One LLM call gets the picked pieces and the whole active wardrobe, and suggests 3-5 new clothes from the same enums (type, colour, pattern, fabric, sleeve or length), each with the picked pieces it goes with and a short reason. Code drops any suggestion with the same type and colour as something they own or something already suggested. Each request costs one unit of the daily "suggestions" allowance, given back if the AI fails or nothing new comes back. Results show a garment icon in the suggested colour, a plain name ("Olive linen blazer"), the reason and which pieces it goes with. There are no store links, prices or shoes and accessories. Requests are saved in the `shopRequests` collection and listed under the Shop tab (swipe left to delete). API: `GET/POST /api/shop`, `GET/DELETE /api/shop/:id`.
- **Tab bar** (15 Dec 2026): Wardrobe, Add, Outfit, Shop. A black pill of overlapping round icon buttons; the active tab grows into a white pill with its label.

## 1. Product summary

A private, permanent digital wardrobe. Users add clothes by uploading photos (one photo may contain several items; the AI separates and tags each one) or by manual selection. Everything is stored as structured data, so later AI calls never need to re-read an image. For an outing the user picks a place, a time and an occasion, and the app suggests outfits that suit the weather and the occasion, with a one-line reason and a visual preview.

### Principles

1. The AI reads each image once. Everything afterwards uses stored data.
2. Code filters and scores. The LLM only chooses from a short pre-built list.
3. Every field is a chip, swatch or toggle. Typing is only for where you're going (optional).
4. Three taps from opening the app to seeing an outfit.
5. Mom and Sis must be able to use it alone: big tap targets, plain words, no jargon.

### MVP scope

- In: Google login, multi-item photo upload with AI split and tagging, review and edit, wardrobe grid with filters, manual add, weather-aware outfit plans (weather picked by the user), collage preview, optional AI-generated preview image, mark as worn.
- Out for now: shoes, accessories, shopping assistant, friends and borrowing, native app.

## 2. Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (App Router, TypeScript strict) | UI and API in one repo, easy Vercel deploy |
| UI | Tailwind CSS + shadcn/ui | Accessible Sheet, ToggleGroup, Dialog components, minimal look |
| Auth | Auth.js (next-auth v5), Google provider, MongoDB adapter | Google login with almost no code |
| Database | MongoDB Atlas (free M0), official `mongodb` driver, zod for validation | Simple documents, flexible for later features |
| Image storage | Cloudinary (free tier) via the `cloudinary` Node SDK | Free for the MVP, CDN delivery. Never store images in MongoDB |
| Image processing | Client: `browser-image-compression`. Server: `sharp` | Shrink before upload, crop items after detection |
| Vision and text AI | Google Gemini API via `@google/genai`, a Flash-tier model (id in env) | Structured JSON output and bounding boxes, cheap |
| Image generation | A Gemini image model that accepts reference images (id in env) | Only on demand |
| Client data | TanStack Query | Caching, optimistic edits |
| Tests | Vitest for logic, one Playwright smoke test | Keep it light |
| Hosting | Vercel Hobby | Personal, non-commercial use |

AI routes must use the Node runtime (`export const runtime = 'nodejs'`) because of `sharp`, and set `maxDuration` to 60.

## 3. Architecture

Upload flow: browser compresses the photo, then `POST /api/photos`. The server stores the original in Cloudinary, calls Gemini once to detect and tag every garment with a bounding box, crops each garment with `sharp`, stores the crops, and saves items with `status: draft`. The review screen confirms or edits them and they become `active`.

Suggest flow: `POST /api/outfits/suggest`. The server fetches weather, filters and scores outfit combinations in code, sends about a dozen compact candidates to Gemini, and returns the three it picks with one-line reasons. If Gemini fails, the top three by score are returned with templated reasons.

## 4. Data model (MongoDB)

Every document carries `userId`. Every query is scoped to the session user. Never trust a client-sent userId.

### Enums (single source of truth: `src/lib/wardrobe/enums.ts`)

| Field | Values |
| --- | --- |
| group | top, bottom, outer, onepiece, other |
| category (top) | tshirt, shirt, polo, blouse, tank, sweater, hoodie |
| category (bottom) | shorts, jeans, chinos, trousers, joggers, skirt, leggings |
| category (outer) | jacket, blazer, cardigan |
| category (onepiece) | dress, jumpsuit |
| category (other) | sarong, kurta, saree, traditional, other |
| color | black, white, grey, navy, blue, lightblue, green, olive, beige, brown, red, pink, yellow, orange, purple, multi |
| pattern | plain, striped, checked, floral, graphic, textured, other |
| fabric | cotton, linen, polyester, rayon, denim, wool, knit, fleece, silk, nylon, leather, blend, unknown |
| sleeve (tops, outer, onepiece) | sleeveless, short, threequarter, long |
| length (bottoms, onepiece) | short, knee, full |
| occasion (multi-select) | casual, work, formal, party, sport, festive |
| status | draft, active, laundry, archived |

Color tone (derived): neutral = black, white, grey, navy, beige, brown, lightblue. Everything else is accent. Each color has a hex for the swatch.

### Fabric table (`fabrics.ts`)

| Fabric | Warmth 1-5 | Breathability 1-5 |
| --- | --- | --- |
| linen | 1 | 5 |
| cotton | 2 | 4 |
| rayon | 2 | 4 |
| silk | 2 | 3 |
| nylon | 2 | 2 |
| denim | 3 | 2 |
| polyester | 3 | 1 |
| blend, unknown | 3 | 3 |
| knit | 4 | 3 |
| leather | 4 | 1 |
| wool | 5 | 2 |
| fleece | 5 | 1 |

Final `warmth` = fabric warmth + sleeve adjustment (sleeveless -1, long +1) + length adjustment (short -1, full +1), clamped to 1-5. `breathability` comes from the fabric only. Users never enter warmth; it is computed.

### `users` (Auth.js adapter creates the base; we add fields)

- `places`: array of `{ id, name, lat, lon, isDefault }`
- `prefs`: `{ largeText: boolean }`

### `wardrobeItems`

- `_id`, `userId`, `ownerId` (same as userId for now; needed later for borrowing)
- `status`, `group`, `category`, `color`, `secondaryColor?`, `pattern`, `fabric`, `sleeve?`, `length?`, `occasions[]`
- `warmth`, `breathability` (derived by `finalizeItem`)
- `imageUrl` (cropped, 800px webp), `thumbUrl` (300px), `sourcePhotoUrl`, `sourceBox` (normalized box in the source photo)
- `compactLine` (derived, used for LLM input and nothing else)
- `ai`: `{ model, confidence: low|medium|high, edited: boolean }`
- `lastWornAt?`, `createdAt`, `updatedAt`

`finalizeItem(item)` is the single pure function that recomputes `warmth`, `breathability` and `compactLine`. It runs on every create and update.

### `outfits`

- `userId`, `itemIds[]`, `context: { placeId, placeName, date, timeSlot, occasion, weather }`, `reason`, `previewImageUrl?`, `wornAt?`, `createdAt`

### `usage`

- `userId`, `day`, counters for `photos`, `suggestions`, `imageGens` (daily caps)

### Indexes

`wardrobeItems`: `{ userId: 1, status: 1, group: 1 }`. `outfits`: `{ userId: 1, createdAt: -1 }`. `usage`: `{ userId: 1, day: 1 }` unique.

## 5. AI pipeline

### 5.1 Photo tagging (one Gemini call per photo, many items per call)

Input: the photo, resized on the client to at most 1600px on the long edge, JPEG quality about 0.8. HEIC from iPhones must be converted on the client.

Output: use Gemini structured output (`responseSchema` generated from the zod schema), temperature 0 to 0.2. Each item in `items[]`:

- `box_2d`: `[ymin, xmin, ymax, xmax]`, normalized to 0-1000
- `category`, `color`, `secondaryColor?`, `pattern`, `fabric`, `sleeve?`, `length?`, `occasions[]` (1-3 values), `confidence` (low, medium, high)

Prompt (keep it short, enums come from the schema):

```
You are a wardrobe cataloguer. The photo may show one or several garments, laid out flat, hanging, or worn by a person.
List every distinct garment you can see, once each. Ignore shoes, bags, jewellery, hats, people and background.
For each garment return a tight bounding box [ymin, xmin, ymax, xmax] on a 0-1000 scale, then tag it using only the allowed values.
If a garment is partly hidden, still list it and set confidence to low.
Fabric: give your best visual guess. Use unknown if you cannot tell.
Occasions: choose the 1-3 occasions this garment suits best.
Order items from top to bottom, then left to right.
```

Server steps after the call:

1. Validate with zod. Drop items with an invalid box or a box smaller than 2 percent of the image.
2. Re-sort by box centre (top to bottom, then left to right). Do not trust the model's order.
3. Call `sharp(buffer).rotate()` first to respect EXIF, then crop with 4 percent padding, clamped to the image. Output a 800px webp and a 300px thumbnail.
4. Upload to Cloudinary, run `finalizeItem`, insert as `draft`, return the drafts.

Failure handling: retry once after 2 seconds. If zero items are detected, or the call fails, return an empty list and the UI offers 'Add manually' and 'Try again'. If a single box is invalid, use the full photo for that item.

Batch uploads: the client sends photos one at a time with a concurrency of 3 and shows per-photo progress.

### 5.2 Review and edit

Draft items appear as a swipe-style card stack. Each card shows the cropped image and chips for category, color, pattern, fabric, sleeve or length, and occasions. Fields with low confidence, and fabric when it is unknown, are visually highlighted. Actions: tick to confirm in one tap, tap any chip to edit, remove, or 'Use whole photo' when the crop is wrong. A 'Confirm all high-confidence' button handles the rest in one tap. Drafts persist in the database, so a refresh never loses them.

### 5.3 Outfit engine (`src/lib/outfits/`, pure functions, unit tested)

Inputs: place, date (today or tomorrow), time slot (morning 9h, afternoon 14h, evening 19h, night 22h), occasion.

**Step 1, weather.** The user picks the band with chips (no lookup; see owner decisions). Band constraints:

| Band | Feels-like | Constraints |
| --- | --- | --- |
| hot | 30 °C or more | all items warmth 2 or less, tops breathability 4 or more, no outer |
| warm | 25-29 °C | warmth 3 or less, tops breathability 3 or more, no outer |
| mild | 18-24 °C | warmth 4 or less, outer optional |
| cool | below 18 °C | at least one layer with warmth 3 or more, outer recommended |

If humidity is above 75 percent in hot or warm bands, require breathability 4 or more for tops. If rain probability is 50 percent or more, set a `rain` flag.

**Step 2, filter.** Active items only. Keep items whose `occasions` include the chosen occasion. If that leaves fewer than 2 tops or 2 bottoms, drop the occasion filter and mark the result `relaxed`.

**Step 3, combine.** Pre-score items, keep the best 8 tops, 8 bottoms and 3 outers, then form combinations: top + bottom, optional outer when the band allows, and one-piece items on their own. Never more than a few hundred combinations.

**Step 4, score** (additive):

| Rule | Points |
| --- | --- |
| Neutral with anything, or two neutrals | +2 |
| Neutral plus one accent color | +2 |
| Two different accent colors | -2 |
| Both pieces patterned (not plain, not textured) | -4 |
| Exactly one piece patterned | +1 |
| Evening or night and piece is dark (black, navy, brown, grey, olive) | +1 each |
| Afternoon in hot band and piece is light (white, beige, lightblue, pink, yellow) | +1 each |
| Rain flag and light bottom (white, beige) | -2 |
| Formal or work occasion and category in shirt, blouse, trousers, blazer, dress | +2 each |
| Worn in the last 3 days | -3 per item |
| Worn in the last 7 days | -1 per item |
| Small seeded random jitter, so 'Another' gives variety | +0 to 1 |

Keep the top 12 combinations with no more than 2 sharing the same top.

**Step 5, LLM pick.** Send Gemini the context (place, band, feels-like, humidity, rain, occasion, time) and the candidates in a compact form, one per line, using request-local numbers rather than database ids:

```
#3 T:shirt/white/plain/linen/short/b5 + B:chinos/beige/plain/cotton/full/b4
```

Ask it to choose 3 distinct outfits and return only JSON: `{ picks: [{ n: number, reason: string }] }`, reason at most 15 words. Expected size: roughly 400 input tokens and 100 output tokens. The client passes `excludeKeys` so 'Another' never repeats an outfit.

### 5.4 Preview

- **Collage (default, free):** a client component that stacks the cropped item images in order (outer, top, bottom) on a clean background. Always accurate.
- **AI image (on demand):** `POST /api/outfits/:id/preview` sends the 2-4 cropped item images to the image model with this instruction: 'Create a clean, realistic full-length fashion image of one person wearing exactly these garments. Do not change their colors, patterns or shapes, and do not add other clothing items.' Save the result to Cloudinary as `previewImageUrl` and never regenerate silently. Cap at 5 generations per user per day.

## 6. Auth and security

- Auth.js v5 with the Google provider and the MongoDB adapter, JWT session strategy set explicitly. Expose `session.user.id`.
- `ALLOWED_EMAILS` (comma separated) is checked in the `signIn` callback. Empty means anyone can sign in. For a personal project, keep it set to family only, which also caps your AI cost.
- Middleware protects everything except `/login` and `/api/auth/*`.
- Every route handler starts with `const userId = await requireUserId()`. Every database function takes `userId` as a required argument.
- Cloudinary public ids look like `u/{userId}/{uuid}`. They are unguessable, but delivery URLs are public, so move to signed (authenticated) delivery before inviting more people. Crops and resizes are done with `sharp` before upload, so Cloudinary transformation credits are not spent.
- The Gemini key stays on the server. Never log image bytes.
- Daily caps in the `usage` collection: 100 photos, 100 suggestions, 5 image generations per user.

## 7. API routes

| Route | Purpose |
| --- | --- |
| `POST /api/photos` | Multipart, one compressed photo. Stores, tags, crops, returns draft items |
| `GET /api/items` | List items, filters: status, group, category, color, occasion |
| `POST /api/items` | Manual add (validated enums, runs `finalizeItem`) |
| `PATCH /api/items/:id` | Edit fields, confirm draft, change status |
| `POST /api/items/confirm` | Bulk confirm a list of draft ids |
| `DELETE /api/items/:id` | Delete item and its images |
| `POST /api/outfits/suggest` | Body: placeId, date, timeSlot, occasion, excludeKeys. Returns 3 outfits |
| `POST /api/outfits/:id/worn` | Mark worn, set `lastWornAt` on items |
| `POST /api/outfits/:id/preview` | Generate the AI image (capped) |

All responses are validated with zod. Errors use a consistent `{ error: { code, message } }` shape with friendly messages.

## 8. UI spec

Mobile-first (design at 390px), light off-white background, one accent color, rounded cards, base font 16px or more, tap targets 48px or more, and a large-text toggle in settings. No clutter.

Bottom tab bar with three tabs: **Wardrobe**, **+ Add**, **Outfit**.

- **Login:** one 'Continue with Google' button.
- **Wardrobe:** photo grid with a single row of filter chips (All, Tops, Bottoms, Outer, Other). Tapping an item opens an edit sheet with chip groups and swatches. Items can be marked laundry or removed.
- **Add:** two big buttons, 'Choose photos' (multi-select, also opens the camera on phones) and 'Add manually' (category, color, pattern, fabric chips, then save). After upload: progress, then the review stack.
- **Outfit:** place chips (saved places, default pre-selected), time chips, occasion chips, and a big 'Suggest' button. Defaults: default place, the next sensible time slot, casual. The goal is one tap on 'Suggest' for the daily case.
- **Result:** three outfit cards, each with the collage, a one-line reason, a weather summary line, and buttons 'Wear this', 'Generate image', 'Another'.
- **Settings:** manage places (search and save), large text, sign out.

## 9. Project structure

```
src/
  app/
    (auth)/login/page.tsx
    (app)/wardrobe/page.tsx
    (app)/add/page.tsx
    (app)/outfit/page.tsx
    (app)/settings/page.tsx
    api/ (routes from section 7)
  components/ (chips, swatches, item-card, review-stack, outfit-card, collage)
  lib/
    db/ (client.ts, items.ts, outfits.ts, users.ts, usage.ts)
    wardrobe/ (enums.ts, fabrics.ts, finalize-item.ts, schemas.ts)
    ai/ (gemini.ts, tag-photo.ts, pick-outfits.ts, generate-preview.ts)
    images/ (client-compress.ts, crop.ts, storage.ts)
    weather/ (open-meteo.ts, bands.ts)
    outfits/ (generate.ts, score.ts, compact.ts)
    auth.ts, require-user.ts
scripts/
  eval-tagging.ts
```

## 10. Environment variables

`MONGODB_URI`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`, `GEMINI_API_KEY`, `GEMINI_TEXT_MODEL`, `GEMINI_IMAGE_MODEL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

Google OAuth setup: create an OAuth client in Google Cloud Console, add `http://localhost:3000/api/auth/callback/google` and the production URL equivalent as redirect URIs.

# Part B: Implementation plan for Claude Code

## Ground rules (copy into CLAUDE.md)

- Work one phase at a time. Finish it, run its acceptance checks, commit, then continue.
- TypeScript strict. zod schemas are the source of truth; derive types from them.
- Enums and the fabric table live only in `src/lib/wardrobe/`. Never duplicate value lists, including in the Gemini schema and the UI chips.
- All database access goes through `src/lib/db/*` functions that require `userId`. No raw collection access in route handlers.
- `finalizeItem` is the only place that computes warmth, breathability and `compactLine`.
- Outfit generation and scoring are pure functions with unit tests. The LLM only picks from pre-built candidates.
- Do not add shoes, accessories, friends or shopping features. Do not add dependencies beyond section 2 without a clear reason.
- Check layouts at 390px width. Use shadcn/ui components and chips; avoid free-text inputs.
- If credentials for Cloudinary, Gemini, Google or MongoDB are missing, stop and ask rather than mocking silently. Mocks are fine for tests only.
- Ask the human before changing the data model or the enums.

## Phase 0: Scaffold

Tasks: create the Next.js app (TypeScript, Tailwind, App Router, ESLint), install shadcn/ui, zod, `mongodb`, TanStack Query, Vitest. Add `.env.example` from section 10, the folder structure from section 9, and a MongoDB client singleton.

Acceptance: `npm run dev`, `npm run build`, `npm test` all pass; a health route confirms the database connection.

## Phase 1: Auth

Tasks: Auth.js v5 with Google and the MongoDB adapter, JWT sessions, `ALLOWED_EMAILS` check, middleware, `requireUserId()` helper, login page, app shell with the bottom tab bar and sign out.

Acceptance: unauthenticated users are redirected to `/login`; an allowed Google account signs in and lands on Wardrobe; a disallowed account is rejected; `session.user.id` is available server-side.

## Phase 2: Enums, schemas and storage

Tasks: implement `enums.ts`, `fabrics.ts`, `schemas.ts` and `finalizeItem` with unit tests covering every fabric, sleeve and length combination. Implement Cloudinary storage helpers (`putImage`, `deleteImage`), `crop.ts` (box math plus `sharp` crop with padding and EXIF rotation), and `client-compress.ts` (resize to 1600px, JPEG, HEIC conversion). Implement the items repository with indexes.

Acceptance: unit tests pass; a test script uploads an image to Cloudinary and the delivery URL loads; crop math tests cover edge-clamped boxes.

## Phase 3: AI tagging

Tasks: `gemini.ts` client wrapper, `tag-photo.ts` using structured output built from the zod schema and the prompt in 5.1, `POST /api/photos` implementing the full server flow with retry and failure handling, usage caps, and `scripts/eval-tagging.ts` (see Evaluation below).

Acceptance: a photo with three garments returns three cropped drafts in top-to-bottom order; a photo with no garments returns an empty list without crashing; the eval script runs and prints per-field accuracy.

## Phase 4: Wardrobe UI

Tasks: Add screen (multi-select, compression, concurrency of 3, progress), review card stack with confirm, edit, remove and 'Use whole photo', 'Confirm all high-confidence', manual add flow, wardrobe grid with filter chips, edit sheet, laundry and delete actions, and the items API routes.

Acceptance: uploading 10 photos at once ends in a review stack; confirmed items appear in the grid; editing a chip updates warmth and compactLine; deleting removes the images from Cloudinary; works at 390px with one hand.

## Phase 5: Places and weather (replaced)

Replaced by the owner decisions above: weather is picked with chips and the place is typed, so this phase merges into Phase 6, which becomes a multi-day outfit planner. The original text is kept for reference.

Tasks: Open-Meteo client with caching, `bands.ts` with unit tests for every band and the humidity and rain rules, place search and save in Settings, default place handling.

Acceptance: tests pass for band boundaries; saving Jaffna and Colombo works; the forecast for a chosen date and slot returns feels-like, humidity and rain probability.

## Phase 6: Outfit engine and UI

Tasks: `generate.ts`, `score.ts`, `compact.ts` implementing section 5.3 with unit tests (hot-band excludes polyester tops and outer layers, relaxed occasion fallback, diversity limit, recency penalty), `pick-outfits.ts` with JSON schema and the fallback to top-scored outfits, the suggest and worn routes, and the Outfit screen with one-tap defaults and 'Another'.

Acceptance: with a 30-item wardrobe, a hot and humid Jaffna afternoon never suggests wool, fleece, or outer layers; an evening formal outing favors dark and formal pieces; LLM input stays under about 600 tokens; with the Gemini key removed the fallback still returns three outfits.

## Phase 7: Preview

Tasks: collage component, `generate-preview.ts` and the preview route with daily cap, 'Generate image' button with loading and error states, caching of `previewImageUrl`.

Acceptance: collage renders for outfits of 2 to 3 items; generated image is stored once and reused on revisit; the sixth generation in a day is refused with a friendly message.

## Phase 8: Polish and deploy

Tasks: empty states and friendly errors, large-text toggle, loading skeletons, accessibility pass (labels, contrast, focus), one Playwright smoke test (login stub, add manual item, get suggestion), Vercel deployment with env vars and production Google redirect URI.

Acceptance: Mom and Sis each complete 'add 5 items' and 'get an outfit' unaided on their own phones. Anything they hesitate on gets fixed.

## Evaluation: tagging accuracy

`scripts/eval-tagging.ts` reads a folder of photos plus a `truth.json` that lists the real items per photo, runs the tagging pipeline, and reports per-field accuracy and item recall. Build the truth set from about 30 of your own items, including several multi-item photos and some worn-photo cases.

Targets before moving past Phase 3: item detection recall 90 percent or more; category, color and pattern accuracy 85 percent or more; fabric 60 percent or more is acceptable because users confirm it. If fabric stays poor, add an optional 'photograph the care label' step later.

## Post-MVP design notes

- **Shopping assistant:** code computes a gap report (counts by group, color tone, occasion and heat band, and how many distinct outfits the wardrobe can form per band). Send that report (about 200 tokens) to the LLM and ask what to buy, with fabric, color and which existing items each purchase pairs with. No images involved.
- **Friends and borrowing:** add `friendships` (requesterId, addresseeId, status) and `loans` (itemId, ownerId, borrowerId, since, returnedAt). Items get `shareable: boolean`, and friends see only shareable items. The outfit engine accepts extra borrowed item ids and the outfit records them. `ownerId` already exists, so no migration is needed for existing items.
- **Shoes and accessories:** add new groups to the enums, then add slots to the combination step. The data model does not change.

## Known risks

- Fabric from a photo is a guess, so keep it highlighted in review.
- Crops from worn photos are rough; 'Use whole photo' and manual add are the escape hatches.
- Gemini bounding boxes use `[ymin, xmin, ymax, xmax]` on a 0-1000 scale. Mixing up the axis order is the most likely cropping bug, so cover it with a test.
- iPhone HEIC files and large camera photos break uploads unless handled on the client.
- Vercel function body and time limits: keep client-compressed uploads under about 4 MB and process one photo per request.
- Photos may include people. Keep the Cloudinary public ids unguessable, and move to signed URLs before inviting anyone outside the family.
- Model ids, pricing and free-tier limits change often. Check them before building and keep model ids in env vars.
