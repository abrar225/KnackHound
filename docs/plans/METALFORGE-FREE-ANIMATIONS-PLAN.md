# Plan: bring the MetalForge free animations into the Motion Playbook

Status: Path D (link-only listing) is built and tested; see `docs/MOTION-DIRECTORY.md`. 2026-12-11: the requester confirmed KnackHound lists MetalForge's work as a third party, with credit and links, and does not own or co-own it. Nothing of MetalForge's code, prompts, previews or images is copied. MetalForge's written agreement has not been obtained. The sections below that describe copying or recreating effects (Paths A and B, phases 2 to 5) are not being pursued.
Source: https://metalforge.xyz/?category=free (the request says 371 free animations).

## 0. What is verified and what is not

Verified in this repository (read on 2026-12-11):

- The Playbook has 237 entries in 9 groups. `catalog/motion-playbook.json` is generated from `site/motion-playbook-source/src/registry` and a test fails if the file drifts from the registry.
- Every current entry is MIT and records `license`, `attribution`, `origin`, `source` and `refs`. There are two precedents. The 63 Dithercn entries are third-party MIT code installed unchanged, with the author credited and linked (the model for path A below). The 57 entries derived from outside lists (36 from 77 video classifications, 21 from 41 Oversight Supply sections) are independent recreations. Their attribution says the reference code and assets were not inspected or used (the model for path B). The other 117 are the original Playbook effects.
- Completeness is already enforced the way this task needs it. `tests/coverage.test.ts` asserts the source list lengths (77, 41, 63) and fails if any source item has no entry and no documented blocker.
- Hard-coded counts exist outside the generated files (see section 8).

NOT verified, because metalforge.xyz could not be reached from this session (the network policy refuses the host and DNS does not resolve):

- That the free category holds exactly 371 items.
- What each item exposes: title, technology, preview, code, prompt, author.
- The licence or terms that apply to the free items.
- Whether the site offers a feed, sitemap or API, and whether its terms allow automated reading.
- How many of the 371 duplicate something already in the 237.

Nothing below may be treated as settled until Gates 1 and 2 pass.

## 0a. Gate results from reading the public pages (2026-12-11)

Only the public pages were read (home, `/effects`, `/terms`, `/pricing`, `/privacy`, `robots.txt`, `sitemap.xml`). No effect code was downloaded, copied or stored in the repository.

**Inventory (Gate 1): measured, and it differs from the request.**

- Loading `?category=free` in a browser and scrolling to the end shows **372 tiles, all distinct**, not 371. The unfiltered home page shows 235 tiles, 127 of them free, so the free category is a different, larger list. The 372 are committed as `catalog/intake/metalforge-free-listing-2026-12-11.json` (tile metadata only: title, link, family; no effect code, prompts or media). Either one item was added after the 371 count was taken, or one tile is not an animation. Reconcile before building.
- The sitemap lists 381 URLs (4 are site pages), so it does not match the tile count and cannot serve as the denominator.
- The 372 fall into 65 families. Five families hold most of them: `pixel` 108, `effect` 66, `style` 38, `loaders` 37, `interactions` 25. About three quarters of the list are small variants of a few designs (for example LED-matrix loader patterns and "thinking orb" styles). One parametric entry with presets may serve them better than 372 separate entries. That is a Gate 3 decision.
- The product is "Shaders for SwiftUI, React Native & Web". Every item page was read (372 pages, no errors, no effect code read) and each item classified by ordered, recorded rules (`webStatusRules` in the snapshot):

| Web status | Items | Meaning |
| --- | --- | --- |
| `web` | 243 | The page lists a Web target, or shows HTML or a custom element, or offers standalone HTML or plain files |
| `pixel-frames` | 108 | Pixel-pattern loaders. They render in the browser, but their code is behind a sign-in |
| `native-only` | 17 | SwiftUI and React Native only (8 are the `characters` family), or an Xcode project export |
| `website-unverified` | 3 | `/velde`, `/meadow`, `/akane`: full-page sites with no export controls visible |
| `image-output` | 1 | `/layers`: outputs a GIF or PNG, not code |

So up to 354 of 372 can become web entries, and 18 need a decision (17 native-only plus the image-output item). The three unverified sites need a closer look.

- Code access differs by item. Many pages show a Code tab, the pixel pages say "Sign in to get the code", and some features carry a "PRO" label. Scraping rendered pages is therefore a poor way to get accurate source. The owner's MetalForge source repository, or an export, is the right input for Phase 3.

**Rights (Gate 2): the published terms forbid this.** The Terms of Use (marked "Draft", last updated 2026-11-19) say the shader templates remain MetalForge's property, and grant a licence to ship generated code inside the user's own applications. They then say the user may not:

- "publish, post, share, or open-source the generated shader source code, or otherwise make it available to anyone outside your own project", including "a public or open-source repository ... or a shader or asset library";
- "scrape or bulk-export MetalForge's effects";
- "re-host, scrape, or rebrand the MetalForge site itself without permission".

`robots.txt` allows crawling outside `/api` and account pages, but the Terms still prohibit bulk export. The site credits a named author on its home page.

**Owner statement (superseded).** Earlier in the session the requester selected "owner or co-owner". They then described the intent as attaching MetalForge "as a third party" with credit and a link back, which is a different position. The later description is treated as accurate. KnackHound is not the rights holder, so no owner permission exists. Credit and a link back are courtesy. The Terms do not treat attribution as permission to publish the code.

**Consequence.** Mirroring effects into this public MIT repository, which is Path A, needs written permission from MetalForge's owner that covers publishing in an open-source repository. The permission statement must name who granted it, the date and the scope. Until it is recorded, no effect code, prompt or listing data is copied, and no bulk enumeration is run. Path B needs separate care, because the Terms also forbid bulk export of the listing.

## 0b. Decisions recorded (2026-12-11)

- Granularity: parametric entries with presets, grouped by design family. All 372 items stay tracked one by one in the coverage ledger.
- Non-web items (17 native-only, 1 image-output): documented as blockers in the ledger with a reason. They get no Playbook entry. The 3 unverified full-page sites are decided once their source is read.
- Code source: none. KnackHound does not hold the rights to copy MetalForge's code (see section 0a). Path D lists items and links out instead.
- Still open: MetalForge's written agreement to the listing (recommended even for a link-only directory, since the Terms bar bulk export of their effects); placement of each family in the existing nine groups (proposed in the Phase 1 ledger for review).

## 1. Gates that come before any code

### Gate 1: inventory access

Allow metalforge.xyz in the environment's network settings, or supply an export of the listing. Capture the full free listing once as a dated, hashed snapshot kept in the repo (`site/motion-playbook-source/src/registry/metalforge-taxonomy.ts` plus a raw `docs/metalforge-snapshot.json`). Record the count the site shows, the count captured, and the capture method. The two counts must agree, or the difference is explained item by item. This snapshot is the denominator for "371 of 371".

### Gate 2: rights

`docs/LICENSING.md` requires an explicit, redistributable licence before anything is mirrored, and forbids copying gated or paid material. Read the site's terms and record the exact sentences. Then choose one path:

| Path | When | What lands in the repo |
| --- | --- | --- |
| A. Vendor with attribution | Terms (or written permission from the owner) allow redistribution of code and prompts | The effect source, MetalForge credit, link, licence text, `origin: "metalforge"` |
| B. Clean-room recreation | No usable licence, but the visual behaviour can be described | Original implementations in the existing style of `src/effects/video`. Attribution states the reference code and assets were not inspected. Whoever writes an effect works from the title, category and a recorded behaviour note, never from the site's code |
| C. Link only | Terms forbid both | A resource entry pointing to MetalForge. No Playbook entries |
| D. Attributed directory listing | A third party that is not the rights holder, with MetalForge's written agreement ideally | One Playbook entry per item or family with the title, family, platform status, credit to MetalForge and a link to the item's page. No code, prompts, previews or media are hosted by KnackHound. Users go to MetalForge to get the effect. MetalForge's own MCP is listed as a resource |

If the user owns MetalForge, or holds written permission, record that in the repo (a dated statement in `THIRD_PARTY_NOTICES.md`) and use path A. Without that, path B is the repository's own precedent, but it is a large engineering effort (see section 6), and "integrate all 371" then means 371 recreations, not 371 imports.

### Gate 3: decisions only the owner can make

1. One entry per MetalForge item, or map near-duplicates onto an existing entry as the Oversight list already does (`product-tumble` covers three video classes)? Mapping keeps the catalog smaller, but "371 entries" would then not be literally true. The ledger would still show 371 of 371 accounted for.
2. Placement: the existing 9 groups, or a new group.
3. Whether items that need a paid dependency, a licensed asset or a backend are included as concepts, documented as blockers, or excluded.

## 2. Target design (fits the existing pipeline)

1. **Taxonomy file.** `metalforge-taxonomy.ts` holds one row per source item: stable `slug`, title, category, technology, source URL, snapshot date. A test asserts its length equals the Gate 1 count (the same pattern as `expect(VIDEO_CLASSES).toHaveLength(77)`).
2. **Registry.** New `src/registry/metalforge.ts` with a builder like `vid({...})`. New `origin: "metalforge"` and `refs` of `kind: "metalforge"`, `id: <slug>`. Entry ids are namespaced to avoid collisions with the 237 existing ids. The registry test already checks for duplicates.
3. **Effects.** One portable file per effect under `src/effects/metalforge/`, following the existing contract (`params`, `defaults`, `css`, `mount` returning `{update, replay, pause, play, destroy}`). Reduced motion renders a still frame. WebGL effects show a message when WebGL is unavailable.
4. **Provenance fields.** `license` and `attribution` are filled per path. The catalog export test already derives `links` from URLs in `attribution`, so every entry carries a link back to its MetalForge item.
5. **Coverage ledger.** Extend `tests/coverage.test.ts` with a MetalForge section: every taxonomy row maps to at least one entry or to a documented `BLOCKERS` row with a reason. `npm run coverage` regenerates `docs/COVERAGE.md`, which then lists 371 rows with no "NOT COVERED".
6. **Catalog export.** Regenerate `catalog/motion-playbook.json` with `WRITE_MOTION_CATALOG=1`. The existing byte-equality test then guards it.
7. **Routing.** `lib/motion-catalog.js` indexes every entry at load. Check that `find_motion` ranking still returns the right results for existing briefs when the catalog is 2.5 times larger. Add representative MetalForge briefs.

## 3. Phases and exit criteria

**Phase 0: Gates 1 to 3.** Exit: snapshot committed, licence sentences recorded, path chosen, decisions written down.

**Phase 1: ledger.** Build the taxonomy, count test and dedupe map. For every row, record its match against the existing 237 (exact, partial, none) with the reasoning. Exit: 371 rows, each with a disposition (new entry, mapped to an existing entry, blocker, excluded with reason). Review the dispositions before building anything.

**Phase 2: pipeline and pilot.** Implement the registry builder, group wiring and tests. Build about 12 pilot items spanning every technology present (DOM/CSS, scroll, canvas, React, WebGL, Three.js, typography). Run the whole gate set (section 7) on the pilot. Exit: all gates green, build time and bundle size measured, and the pilot reviewed before scaling.

**Phase 3: batches.** Roughly 40 to 50 items per batch, grouped by technology so shared helpers get written once. Each batch ends with lint, typecheck, `npm run test`, smoke tests (desktop, 375 px touch, reduced motion), `validate:exports` for the batch and a refreshed coverage ledger. A batch is not merged with a red gate.

**Phase 4: catalog, site and agent surface.** Regenerate the catalog, search index and docs. Update every count (section 8). Run the site tests and production build. Check the sitemap, canonical URLs and `llms.txt` coverage.

**Phase 5: release gate.** Reconcile the ledger one last time and run the full command set. Report exactly which commands ran. Deploy only on an explicit go-ahead.

## 4. How "371 of 371, none missing" is proven

- The denominator is the committed snapshot, not a number recalled from the site.
- A test fails on a count mismatch, a duplicate slug, an uncovered row or an undocumented blocker.
- `docs/COVERAGE.md` is generated, so a missing item shows as "NOT COVERED".
- The final report states the numbers as new entries, mapped, blocked and excluded, and they must sum to 371.
- If the live site changes after the snapshot, the diff is reviewed before it is added to the denominator.

## 5. Corrections to the premise

- "371 free animations" is the user's figure. It is unchecked until Gate 1.
- If any items are not animations (for example static components), the ledger records that rather than forcing them in.
- Some free listings link to a paid or gated version. Those are excluded or linked (see Gate 3).

## 6. Scale and performance budget

Measured today: catalog file 1.42 MB for 237 entries (about 6 KB each); the previous production build generated 444 routes; `validate:exports` rebuilds 57 effects in a fresh project.

If all 371 become entries, expect about 608 entries, a catalog near 3.6 MB, roughly 370 more routes, and `validate:exports` growing from 57 to about 430 builds. Before Phase 3, measure on the pilot and set limits for:

- cold-start time of `lib/motion-catalog.js` in the MCP server (it parses the whole catalog at load, on the Hostinger Node runtime);
- production build time and memory on Hostinger (the build runs `npm ci` and a Vite build);
- the number of live previews the shell may run at once (existing budget test `test:budget`);
- `find_motion` latency and ranking quality.

If a limit is breached, the fallbacks are lazy-loading prompts per entry, splitting the catalog file, or mapping duplicates instead of adding entries.

## 7. Commands that gate every batch

```bash
cd site/motion-playbook-source
npm run lint && npm run typecheck && npm run test
npm run build
node e2e/smoke.mjs --origin=effect            # also --mobile, --reduced
node e2e/shell.mjs && npm run test:budget
npm run validate:exports
WRITE_COVERAGE=1 npx vitest run               # regenerate the ledger
WRITE_MOTION_CATALOG=1 npx vitest run tests/motion-catalog.test.ts
cd ../.. && npm run validate && node scripts/build-docs.js && npm test
node bench/scorecard/run.mjs --check
```

The e2e suites need Google Chrome at `/usr/bin/google-chrome`. If it is missing in the environment, say so and do not claim those checks ran.

## 8. Places that carry the current count and must change

`README.md` (badge and the count marker), `catalog/counts.json`, `site/app/not-found.tsx`, `site/motion-playbook-source/README.md`, `docs/COVERAGE.md` (generated), `docs/PLAYBOOK-PRODUCTION-PLAN.md` (history; leave and add a dated note), `THIRD_PARTY_NOTICES.md` (new source entry). Use the `<!--count:...-->` markers where they exist; do not write a count by hand elsewhere without a marker.

## 9. Risks

| Risk | Mitigation |
| --- | --- |
| Terms forbid copying | Gate 2 decides the path before any import. Path B or C then applies |
| Clean-room discipline breaks (someone reads the site's code) | Record behaviour notes first. Writers use only the notes. Log it in each entry's attribution |
| The count is not 371, or the site changes | Snapshot and diff review (section 4) |
| Duplicates inflate the catalog | Phase 1 dedupe map and the mapping policy in Gate 3 |
| Heavy items degrade previews or the build | Pilot measurements and budgets (section 6) |
| Paid or gated items sneak in | Gate 3, and `docs/LICENSING.md` forbids copying paid material |
| A batch merged with a red gate | Section 7 is a hard rule |

## 10. Open questions for the owner

1. Do you own MetalForge or hold written permission to reuse its free animations in KnackHound? If not, which path (B or C)?
2. May the session reach metalforge.xyz, or will you supply an export of the free listing?
3. One entry per item, or map near-duplicates onto existing entries?
4. Existing groups or a new group?
5. How should paid, gated or backend-dependent items be handled?
