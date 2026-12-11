# Motion directory: link-only listings from other creators

The Motion Playbook holds KnackHound's own runnable examples. The motion directory is separate. It lists animations made by other creators so that a user or agent can find them, then go to the creator's own page for the effect.

## What a listing is

A listing is a name, a family label written for this directory, and a link to the creator's page. That is all.

- No code, prompts, previews, images or descriptions from the creator are stored or served.
- Listings are not Playbook entries. They are not counted as demos, have no KnackHound prompt and do not use the `/playbook/<id>` pages. The Playbook's 237 entries and their guarantees are unchanged.
- Every response that returns a listing carries the creator's credit and a link to their terms. KnackHound puts no label of its own on their work.
- The effects, names and assets belong to their creators. Each creator's terms apply to anything taken from their site.

## What is listed

| Source | Items | Read from | Date |
| --- | --- | --- | --- |
| [MetalForge](https://metalforge.xyz/) | 372 | [its free category](https://metalforge.xyz/?category=free) | 2026-12-11 |

The raw read is kept in `catalog/intake/metalforge-free-listing-2026-12-11.json`: tile names, links and families, plus a recorded web status for each item. Each item's page was opened to read which platforms it offers. No effect code was read. The count on the live site can change after the read.

Web status is one of `web` (a Web target, HTML or a custom element is offered), `pixel-frames` (a pixel pattern that renders in the browser), `native-only` (SwiftUI or React Native only), `image-output` (outputs a GIF or PNG) and `website-unverified` (a full-page site with no export controls visible). Only the first, second and last are returned for web searches. A brief that names SwiftUI, React Native or native returns the native-only items too, and a brief that asks for a GIF or PNG returns the image item.

## How agents and people reach it

- `find_motion` (MCP, `knackhound find-motion` and `/api/kit?motionQuery=`) returns Playbook `matches` as before. When the brief sets no group, interaction or technology filter, it can add a separate `directory` field with matching families and items. The directory has no data for those filters, so setting one skips it.
- `get_motion` (and `knackhound get-motion`, `/api/kit?motion=`) accepts a listing ID or a family ID. It returns the creator, credit and link, with `prompt: null`. A family returns up to 60 member links.
- The site lists everything at `/playbook/directory`, linked from `/playbook` and included in the sitemap.

IDs are `metalforge-<page path>` for items and `metalforge-<family>` for families. They cannot collide with Playbook IDs, and a test checks that.

## Regenerate and check

```bash
node scripts/build-motion-directory.js           # rebuild catalog/motion-directory.json from the snapshot
node scripts/build-motion-directory.js --check   # fail if the file differs from the snapshot
node --test tests/motion-directory.test.cjs
node scripts/build-docs.js                       # refreshes THIRD_PARTY_NOTICES.md
```

The test suite checks that every item in the snapshot is listed once with its own link, that the file matches the generator, that a listing holds nothing but its allowed fields, and that no ID collides with the Playbook.

## Adding or removing a source

To add a creator, first read their terms. Link-only listing still uses their names in bulk, so ask for their agreement where the terms do not clearly allow it, and record the reply. Save a dated snapshot under `catalog/intake/`, add the source and its family labels to `scripts/build-motion-directory.js`, rebuild, and extend the tests.

To remove a source, for example when a creator asks: delete its snapshot and its entries in the generator, rebuild, regenerate the docs, and commit. Nothing else holds their material.
