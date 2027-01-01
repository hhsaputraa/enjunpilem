# Shared Films Clean Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign halaman Shared Films di Desktop dan Mobile menjadi antarmuka editorial yang bersih, modern, bebas elemen palsu, langsung terbaca di atas fold, dilengkapi pencarian pintar hingga ke judul film di dalam koleksi, filter/sort cepat, deep-link URL untuk share real, dan aksi salin koleksi ke pustaka pribadi.

**Architecture:** Memusatkan query Supabase, enrichment metadata riil, smart search/filter/sort, formatting tanggal, dan duplikasi koleksi di `src/services/sharedCollections.ts` + `src/hooks/useSharedCollections.ts`, membangun komponen visual terpisah (`SharedPosterMosaic`, `SharedCollectionCard`, `SharedCollectionActions`), lalu mengintegrasikannya secara paralel ke Desktop (`src/pages/SharedFilms.tsx`, `src/components/CollectionDetails.tsx`) dan Mobile (`src/components/mobile/pages/MobileSharedFilms.tsx`, `src/components/mobile/pages/MobileCollectionDetails.tsx`, `src/components/mobile/pages/MobileCollections.tsx`).

**Tech Stack:** Vite, React 18, TypeScript, Tailwind CSS v3, Shadcn UI (Radix), TanStack React Query v5, React Router DOM v6, Supabase JS, Lucide React, Vitest + React Testing Library.

## Global Constraints
- **Dual-Tree Parity (`AGENTS.md` Rule #1):** Setiap perubahan fitur di Desktop (`src/pages/SharedFilms.tsx`, `src/components/CollectionDetails.tsx`) wajib disinkronkan dengan Mobile (`src/components/mobile/pages/MobileSharedFilms.tsx`, `src/components/mobile/pages/MobileCollectionDetails.tsx`).
- **UI Layout Guardrails (`AGENTS.md` Rule #2):** Pertahankan `pb-24` / `pb-safe-bottom` pada halaman mobile agar tidak tertutup `BottomNav` (`z-50`). Gunakan `aspect-[16/9]` / `aspect-[2/3]`, hindari tinggi hero statis besar seperti `h-[450px]`.
- **Null Safety (`AGENTS.md` Rule #3):** Semua field dari Supabase (`profiles`, `collection_items`, `vote_average`, `created_at`, `poster_path`, `title`, `name`) wajib memakai optional chaining dan fallback aman.
- **Zero DB Migration:** Gunakan tabel eksisting (`collections`, `collection_items`, `profiles`) tanpa perubahan skema Supabase.
- **Copywriting & Theme:** Bahasa Indonesia konsisten di Desktop & Mobile, mendukung Light & Dark mode penuh menggunakan token semantik Tailwind (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `text-primary`).
- **Verification (`AGENTS.md` Rule #4):** Wajib lulus `npm run verify-all` sebelum selesai.

---

### Task 1: Shared Collections Data Layer, Pure Helpers & Unit Tests

**Files:**
- Create: `src/services/sharedCollections.ts`
- Create: `src/hooks/useSharedCollections.ts`
- Test: `src/test/SharedCollections.test.ts`

**Interfaces:**
- Consumes: `supabase` (`@/integrations/supabase/client`), `useQuery` / `useMutation` / `useQueryClient` (`@tanstack/react-query`)
- Produces:
  - Types: `SharedCollectionItem`, `SharedCollectionRaw`, `EnrichedSharedCollection`, `SharedCollectionFilter`, `SharedCollectionSort`, `SharedCollectionMatch`, `SharedCollectionsStats`
  - Pure functions: `enrichSharedCollection`, `filterAndSortSharedCollections`, `computeSharedCollectionsStats`, `formatRelativeSharedDate`, `buildSharedCollectionUrl`, `copyTextToClipboard`
  - Async services: `fetchSharedCollections`, `fetchSharedCollectionById`, `duplicateSharedCollection`
  - Hooks: `useSharedCollections`, `useSharedCollectionById`, `useDuplicateSharedCollection`

- [ ] **Step 1: Write failing unit tests in `src/test/SharedCollections.test.ts`**

```typescript
import { describe, expect, test } from 'vitest';
import {
  buildSharedCollectionUrl,
  computeSharedCollectionsStats,
  enrichSharedCollection,
  filterAndSortSharedCollections,
  formatRelativeSharedDate,
  SharedCollectionRaw,
} from '@/services/sharedCollections';

const SAMPLE_RAW: SharedCollectionRaw[] = [
  {
    id: 'col-1',
    name: 'Sci-Fi Wajib Tonton',
    description: 'Film fiksi ilmiah dengan konsep pikiran.',
    user_id: 'user-1',
    created_at: '2026-12-30T10:00:00.000Z',
    profiles: { username: 'nolanfan', avatar_url: '/avatar-1.png' },
    collection_items: [
      {
        id: 'i-1',
        media_id: 157336,
        media_type: 'movie',
        title: 'Interstellar',
        name: null,
        poster_path: '/interstellar.jpg',
        vote_average: 8.6,
        release_date: '2014-11-05',
        first_air_date: null,
        sort_order: 0,
      },
      {
        id: 'i-2',
        media_id: 66732,
        media_type: 'tv',
        title: null,
        name: 'Dark',
        poster_path: '/dark.jpg',
        vote_average: 8.4,
        release_date: null,
        first_air_date: '2017-12-01',
        sort_order: 1,
      },
    ],
  },
  {
    id: 'col-2',
    name: 'Komedi Santai',
    description: null,
    user_id: 'user-2',
    created_at: '2026-12-20T10:00:00.000Z',
    profiles: null,
    collection_items: [
      {
        id: 'i-3',
        media_id: 120467,
        media_type: 'movie',
        title: 'The Grand Budapest Hotel',
        name: null,
        poster_path: null,
        vote_average: 7.0,
        release_date: '2014-02-26',
        first_air_date: null,
        sort_order: 0,
      },
    ],
  },
];

describe('sharedCollections service helpers', () => {
  test('enrichSharedCollection computes real stats safely with null fields', () => {
    const first = enrichSharedCollection(SAMPLE_RAW[0]);
    expect(first.ownerName).toBe('nolanfan');
    expect(first.itemCount).toBe(2);
    expect(first.movieCount).toBe(1);
    expect(first.tvCount).toBe(1);
    expect(first.avgRating).toBe(8.5);
    expect(first.previewTitles).toEqual(['Interstellar', 'Dark']);
    expect(first.previewPosters).toEqual(['/interstellar.jpg', '/dark.jpg']);

    const second = enrichSharedCollection(SAMPLE_RAW[1]);
    expect(second.ownerName).toBe('Pengguna');
    expect(second.ownerAvatar).toBeNull();
    expect(second.avgRating).toBe(7);
    expect(second.previewPosters).toEqual([]);
  });

  test('filterAndSortSharedCollections matches nested film titles and exposes matchedItemTitle', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);
    const results = filterAndSortSharedCollections(enriched, {
      query: 'interstellar',
      filter: 'all',
      sort: 'newest',
    });

    expect(results).toHaveLength(1);
    expect(results[0].collection.id).toBe('col-1');
    expect(results[0].matchedItemTitle).toBe('Interstellar');
  });

  test('filterAndSortSharedCollections filters by media type, high rating, curator, and mine', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'tv', sort: 'newest' })
    ).toHaveLength(1);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'top_rated', sort: 'newest' })
    ).toHaveLength(1);

    expect(
      filterAndSortSharedCollections(enriched, {
        query: '',
        filter: 'mine',
        sort: 'newest',
        currentUserId: 'user-2',
      })[0].collection.id
    ).toBe('col-2');

    expect(
      filterAndSortSharedCollections(enriched, {
        query: '',
        filter: 'all',
        sort: 'newest',
        curator: 'nolanfan',
      })
    ).toHaveLength(1);
  });

  test('filterAndSortSharedCollections sorts by items_desc, rating_desc, and title_asc', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'all', sort: 'title_asc' }).map(
        (r) => r.collection.id
      )
    ).toEqual(['col-2', 'col-1']);

    expect(
      filterAndSortSharedCollections(enriched, { query: '', filter: 'all', sort: 'items_desc' }).map(
        (r) => r.collection.id
      )
    ).toEqual(['col-1', 'col-2']);
  });

  test('computeSharedCollectionsStats aggregates unique curators and total items', () => {
    const enriched = SAMPLE_RAW.map(enrichSharedCollection);
    const stats = computeSharedCollectionsStats(enriched);
    expect(stats).toEqual({ totalCollections: 2, totalItems: 3, totalCurators: 2 });
  });

  test('formatRelativeSharedDate formats Indonesian relative labels safely', () => {
    const now = new Date('2027-01-01T12:00:00.000Z');
    expect(formatRelativeSharedDate('2027-01-01T11:55:00.000Z', now)).toBe('Baru saja');
    expect(formatRelativeSharedDate('2027-01-01T09:00:00.000Z', now)).toBe('3 jam lalu');
    expect(formatRelativeSharedDate('2026-12-29T12:00:00.000Z', now)).toBe('3 hari lalu');
    expect(formatRelativeSharedDate('invalid-date', now)).toBe('');
  });

  test('buildSharedCollectionUrl produces canonical deep-link URL', () => {
    expect(buildSharedCollectionUrl('abc-123', 'https://enjunpilem.app')).toBe(
      'https://enjunpilem.app/shared-films?collection=abc-123'
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/test/SharedCollections.test.ts`
Expected: FAIL because `@/services/sharedCollections` does not exist yet.

- [ ] **Step 3: Implement `src/services/sharedCollections.ts`**

Create `src/services/sharedCollections.ts` implementing:
- Interfaces: `SharedCollectionItem`, `SharedCollectionRaw`, `EnrichedSharedCollection`, `SharedCollectionFilter` (`'all' | 'movie' | 'tv' | 'top_rated' | 'mine'`), `SharedCollectionSort` (`'newest' | 'items_desc' | 'rating_desc' | 'title_asc'`), `SharedCollectionMatch`, `SharedCollectionsStats`.
- `enrichSharedCollection(raw)`: sorts `collection_items` by `sort_order` safely, computes `ownerName`, `ownerAvatar`, `itemCount`, `movieCount`, `tvCount`, `avgRating` (average of finite `vote_average > 0` rounded to 1 decimal), `previewPosters` (up to 4 non-empty `poster_path`), `previewTitles` (up to 4 titles/names), `searchableTitles` (all lowercase titles/names).
- `filterAndSortSharedCollections(collections, options)`: applies curator filter, quick filter (`movie`, `tv`, `top_rated` >= 7.5, `mine`), smart search across collection name, description, `@ownerName`, and nested item titles (returning `matchedItemTitle` only when the match comes from a nested film/series rather than collection title/description/curator), and deterministic sort.
- `computeSharedCollectionsStats(collections)`: returns `{ totalCollections, totalItems, totalCurators }`.
- `formatRelativeSharedDate(isoDate, now = new Date())`: Indonesian relative formatter (`Baru saja`, `X menit lalu`, `X jam lalu`, `X hari lalu`, `X minggu lalu`, atau `DD MMM YYYY` untuk > 30 hari).
- `buildSharedCollectionUrl(collectionId, origin?)` and `copyTextToClipboard(text)`.
- `fetchSharedCollections()`: Supabase query selecting `id, name, description, user_id, created_at, profiles:user_id ( username, avatar_url ), collection_items ( id, media_id, media_type, title, name, poster_path, vote_average, release_date, first_air_date, sort_order )` where `is_shared = true`, ordered by `created_at` desc, limit 100, filtering out empty collections (`itemCount > 0`), and mapping via `enrichSharedCollection`.
- `fetchSharedCollectionById(collectionId)`: fetches a single shared collection by `id` (`is_shared = true`) and returns `EnrichedSharedCollection | null`.
- `duplicateSharedCollection({ sourceCollectionId, userId })`: fetches the shared source collection and its full `collection_items`, inserts a new private collection (`is_shared: false`) for `userId`, bulk-inserts all items preserving `sort_order`, and returns `{ id, name, itemCount }`.

- [ ] **Step 4: Implement `src/hooks/useSharedCollections.ts`**

Create `src/hooks/useSharedCollections.ts` wrapping `fetchSharedCollections` (`queryKey: ['shared-collections']`), `fetchSharedCollectionById` (`queryKey: ['shared-collection', collectionId]`), and `duplicateSharedCollection` (`useMutation` invalidating `['collections']`).

- [ ] **Step 5: Run unit tests to verify they pass**

Run: `npx vitest run src/test/SharedCollections.test.ts`
Expected: PASS (all tests green).

- [ ] **Step 6: Commit Task 1**

```bash
git add src/services/sharedCollections.ts src/hooks/useSharedCollections.ts src/test/SharedCollections.test.ts
git commit -m "feat(shared-films): add shared collections data layer, smart matching, and unit tests"
```

---

### Task 2: Reusable Clean UI Components (Poster Mosaic, Card, & Detail Actions)

**Files:**
- Create: `src/components/shared/SharedPosterMosaic.tsx`
- Create: `src/components/shared/SharedCollectionCard.tsx`
- Create: `src/components/shared/SharedCollectionActions.tsx`

**Interfaces:**
- Consumes: `EnrichedSharedCollection`, `formatRelativeSharedDate`, `buildSharedCollectionUrl`, `copyTextToClipboard` (`@/services/sharedCollections`), `getImageUrl` (`@/services/tmdb`)
- Produces:
  - `SharedPosterMosaic({ posters, totalCount, title, compact? })`
  - `SharedCollectionCard({ collection, matchedItemTitle?, variant, onSelect, onCuratorClick, onCopyLink })`
  - `SharedCollectionActions({ collectionId, collectionName, isOwner, isDuplicating, isDuplicated, onCopyLink, onDuplicate, compact? })`

- [ ] **Step 1: Create `src/components/shared/SharedPosterMosaic.tsx`**
  - Renders clean edge-to-edge `aspect-[16/9]` container with `rounded-xl overflow-hidden bg-muted ring-1 ring-border/40`.
  - Adaptive grid columns based on available posters (1–4 columns, `gap-0.5`), each poster crisp and upright (no rotated fan stack, no heavy blur overlay).
  - Subtle bottom gradient only at bottom edge for legibility, plus `+N` subtle badge overlay on the 4th tile when `totalCount > 4`.
  - Clean empty/no-poster fallback with `Film` icon.

- [ ] **Step 2: Create `src/components/shared/SharedCollectionCard.tsx`**
  - Supports 3 variants:
    - `'grid'`: Desktop card (`rounded-2xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all`) with `SharedPosterMosaic`, title + real `★ avgRating` pill, description or preview titles (`Interstellar, Dark, Dune...`), optional `"Berisi: ..."` match chip, and single-row footer (avatar + clickable `@username` + `•` + relative time on left; `X Film · Y TV` + real Copy Link icon button with 2s `Check` feedback on right).
    - `'list'`: Desktop horizontal editorial row (`flex items-center gap-4 p-3.5 rounded-2xl border border-border/70 bg-card hover:border-primary/40`) with compact `SharedPosterMosaic` (`w-44 shrink-0`), title + description/preview titles + curator meta in middle, and item count + Copy Link + chevron on right.
    - `'mobile'`: Touch-friendly full-width card (`rounded-2xl border border-border/70 bg-card active:scale-[0.99] transition-transform`) with `SharedPosterMosaic`, crisp metadata hierarchy, 44px touch target Copy Link button, and `[content-visibility:auto]` for smooth mobile scrolling.
  - Zero fake likes/comments/views and zero hover overlay covering the posters.

- [ ] **Step 3: Create `src/components/shared/SharedCollectionActions.tsx`**
  - Renders two clear buttons for shared collection detail views:
    - **Bagikan** (`Link2` / `Check`, variant `outline`): copies canonical URL and triggers feedback.
    - **Salin ke Koleksiku** (`CopyPlus` / `Check` / `Loader2`, variant `default`, hidden when `isOwner` is true): triggers duplication into the user's private collections.

- [ ] **Step 4: Type-check the new components**

Run: `npx tsc --noEmit`
Expected: Exit code 0 with zero TypeScript errors.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/components/shared/SharedPosterMosaic.tsx src/components/shared/SharedCollectionCard.tsx src/components/shared/SharedCollectionActions.tsx
git commit -m "feat(shared-films): add clean mosaic, collection card, and detail action components"
```

---

### Task 3: Add Optional `headerActions` Slot to Collection Details (Desktop & Mobile)

**Files:**
- Modify: `src/components/CollectionDetails.tsx`
- Modify: `src/components/mobile/pages/MobileCollectionDetails.tsx`

**Interfaces:**
- Consumes: Existing `CollectionDetailsProps` & `MobileCollectionDetailsProps`
- Produces: Optional `headerActions?: React.ReactNode` prop on both components (100% backward compatible with `Collections.tsx`, `MobileCollections.tsx`, and `MobileWatchlist.tsx`).

- [ ] **Step 1: Update `src/components/CollectionDetails.tsx`**
  - Add `headerActions?: React.ReactNode;` to `CollectionDetailsProps`.
  - Render `{headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}` neatly alongside the header controls (before or beside the search/view toolbar) so shared collection actions sit naturally in the top bar.

- [ ] **Step 2: Update `src/components/mobile/pages/MobileCollectionDetails.tsx`**
  - Add `headerActions?: React.ReactNode;` to `MobileCollectionDetailsProps`.
  - Render `{headerActions && <div className="flex items-center gap-2 flex-wrap">{headerActions}</div>}` cleanly below the collection title/owner row so touch targets remain comfortable (`min-h-[38px]`) without squishing the collection title.

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: Exit code 0.

- [ ] **Step 4: Commit Task 3**

```bash
git add src/components/CollectionDetails.tsx src/components/mobile/pages/MobileCollectionDetails.tsx
git commit -m "feat(collections): add optional headerActions slot for shared detail views"
```

---

### Task 4: Redesign Desktop Shared Films Page (`src/pages/SharedFilms.tsx`)

**Files:**
- Modify: `src/pages/SharedFilms.tsx`

**Interfaces:**
- Consumes: `useSharedCollections`, `useSharedCollectionById`, `useDuplicateSharedCollection`, `filterAndSortSharedCollections`, `computeSharedCollectionsStats`, `buildSharedCollectionUrl`, `copyTextToClipboard`, `SharedCollectionCard`, `SharedCollectionActions`, `CollectionDetails`, `useAuth`, `useToast`, `useSearchParams`
- Produces: Clean Desktop `/shared-films` experience with URL deep-linking (`?collection=<id>`).

- [ ] **Step 1: Rewrite `src/pages/SharedFilms.tsx`**
  - Remove the `h-[450px]` hero banner, fake stats (`24`, `8`, `1.2k`), hardcoded `"Recently Shared"`, and tilted poster stack.
  - Implement Compact Editorial Header (`max-w-[1440px] mx-auto px-6 lg:px-8 pt-7 pb-16`):
    - Title `"Shared Films"` + 1-line subtitle + real inline summary (`X koleksi · Y judul · Z kurator`).
    - Right action: `"Bagikan Koleksimu"` button linking to `/collections`.
  - Implement Discovery Toolbar:
    - Smart Search input (`"Cari koleksi, judul film di dalamnya, atau @kurator..."`) with clear `X` button.
    - Quick Filter Chips (`Semua`, `Film`, `Serial TV`, `Rating 7.5+`, plus `Koleksiku` when user has shared collections).
    - Active Curator pill (`Kurator: @username ×`) when a curator is clicked.
    - Sort `Select` (`Terbaru`, `Terbanyak Judul`, `Rating Tertinggi`, `Nama A–Z`).
    - `Grid` / `List` view switcher.
  - Implement URL deep-link `?collection=<id>`:
    - Selecting a card pushes `?collection=<id>` via `useSearchParams`.
    - Back button clears `collection` param cleanly.
    - Supports cold deep-link loading via `useSharedCollectionById` and shows a clean fallback state if the collection is missing or private.
    - Injects `SharedCollectionActions` (`Bagikan Link` + `Salin ke Koleksiku`) into `CollectionDetails` via `headerActions`.
  - Implement crisp Loading Skeletons (matching card shape), Error State with Retry button, Contextual Empty State (Reset Filter vs Bagikan Koleksi), and clean Pagination (`12` items/page).

- [ ] **Step 2: Type-check Desktop page**

Run: `npx tsc --noEmit`
Expected: Exit code 0.

- [ ] **Step 3: Commit Task 4**

```bash
git add src/pages/SharedFilms.tsx
git commit -m "feat(shared-films): redesign desktop SharedFilms with clean editorial UI and smart discovery"
```

---

### Task 5: Redesign Mobile Shared Films Page & Add Mobile Entry Point

**Files:**
- Modify: `src/components/mobile/pages/MobileSharedFilms.tsx`
- Modify: `src/components/mobile/pages/MobileCollections.tsx`

**Interfaces:**
- Consumes: `useSharedCollections`, `useSharedCollectionById`, `useDuplicateSharedCollection`, `filterAndSortSharedCollections`, `computeSharedCollectionsStats`, `buildSharedCollectionUrl`, `copyTextToClipboard`, `SharedCollectionCard`, `SharedCollectionActions`, `MobileCollectionDetails`, `PageLayout`, `useAuth`, `useToastHelpers`, `useSearchParams`
- Produces: Clean Mobile `/shared-films` experience with full parity to Desktop, proper `BottomNav` clearance (`pb-24`), and 1-tap navigation shortcut from `MobileCollections.tsx`.

- [ ] **Step 1: Rewrite `src/components/mobile/pages/MobileSharedFilms.tsx`**
  - Remove bloated mobile hero, `-mx-4 -mt-4` layout hack, hardcoded `"Baru saja"`, and fake `12`/`3` social buttons.
  - Keep `<PageLayout title="Shared Films" showBackButton={false} actions={...}>` with compact shortcut button to `/collections` in header actions.
  - Wrap main list in `<div className="px-4 pt-4 pb-24 space-y-4">` (preserving `BottomNav` clearance).
  - Compact stats bar (`X koleksi · Y judul`), full-width Smart Search input with clear button, horizontal scrollable filter chips (`overflow-x-auto scrollbar-hide`), active curator pill, and Sort `Select`.
  - Render `SharedCollectionCard` with `variant="mobile"`, real Copy Link using `showSuccess`/`showError` from `useToastHelpers`, and `"Muat Lebih Banyak"` pagination (`8` per batch).
  - Implement URL deep-link `?collection=<id>` rendering `MobileCollectionDetails` inside properly padded `<div className="flex-1 overflow-y-auto px-4 pt-4 pb-24">` with `SharedCollectionActions` (`compact`).
  - Include crisp loading skeletons, error state with retry, and helpful empty states.

- [ ] **Step 2: Add clean Shared Films entry shortcut in `src/components/mobile/pages/MobileCollections.tsx`**
  - Add a compact, unobtrusive 1-row banner/link at the top of `MobileCollections` list (`"Shared Films Komunitas — Jelajahi koleksi publik"` with `Compass` & `ChevronRight` icons) navigating to `/shared-films` so mobile users can reach Shared Films effortlessly.

- [ ] **Step 3: Type-check Mobile pages**

Run: `npx tsc --noEmit`
Expected: Exit code 0.

- [ ] **Step 4: Commit Task 5**

```bash
git add src/components/mobile/pages/MobileSharedFilms.tsx src/components/mobile/pages/MobileCollections.tsx
git commit -m "feat(shared-films): redesign MobileSharedFilms with desktop parity and add mobile entry shortcut"
```

---

### Task 6: UI Safety Smoke Tests & Full Automated Verification

**Files:**
- Modify: `src/test/UiSafety.test.tsx`

**Interfaces:**
- Consumes: `SharedCollectionCard`, `SharedPosterMosaic`, `SharedCollectionActions`, `EnrichedSharedCollection`
- Produces: Automated regression tests guarding null-safety, clean rendering without fake metrics, smart match badge rendering, curator click callback, and copy-link trigger.

- [ ] **Step 1: Add Shared Films UI safety tests to `src/test/UiSafety.test.tsx`**
  - Test `SharedCollectionCard` across `grid`, `list`, and `mobile` variants with null description, missing avatar, missing poster, and `matchedItemTitle` prop:
    - Verifies collection title, `@Pengguna` fallback, real item count, and `"Berisi: ..."` badge render cleanly without crashing.
    - Verifies clicking curator button invokes `onCuratorClick`.
    - Verifies clicking copy-link button invokes `onCopyLink` without triggering `onSelect`.
  - Test `SharedCollectionActions` renders `"Bagikan"` and `"Salin ke Koleksiku"` (and hides `"Salin ke Koleksiku"` when `isOwner={true}`).

- [ ] **Step 2: Run full project verification suite**

Run: `npm run verify-all`
Expected: `check-env`, `tsc --noEmit`, `vitest run`, and `vite build` all exit with code 0.

- [ ] **Step 3: Commit Task 6**

```bash
git add src/test/UiSafety.test.tsx
git commit -m "test(shared-films): add UI safety smoke tests for redesigned shared film components"
```
