# Israel Atlas

An interactive atlas for *The Journey of the Nation of Israel*. The map opens at the traditional date of the First Temple. Click the time readout to jump between eras, use the timeline arrows or Space to explore, or open a guided journey. Search with Ctrl/Command + K. Bookmarks stay on the current device.

## Local development

Use Node 24 or later and npm. Install the locked dependencies with `npm ci`, then start Vite with `npm run dev`. The app needs no API key or backend. The map, fonts, illustrations and data are served locally. Citation links open external sites.

| Command | What it checks |
| --- | --- |
| `npm test` | Negative fixtures, schema validation, citation audit and curation queue |
| `npm test -- --check-links` | Also requests every distinct verified URL and tries a dated archive fallback on failure |
| `npm run lint` | ESLint for source and scripts |
| `npm run build` | Tests, TypeScript and optimized build to `dist` |
| `npx playwright install chromium` | Installs the test browser once |
| `npm run test:browser` | Starts a temporary loopback preview of the production build and tests desktop, tablet and mobile layouts. Set CHROMIUM to use an installed Chromium executable. |

GitHub Actions runs the offline checks, build and browser suite on pushes and pull requests. Manual workflow runs add the live HTTP audit. An HTTP success alone cannot establish reliability. Sites can also return challenges to automated readers.

## Scope and attribution

- See [the contributor guide](CONTENT_EXPANSION.md) for editorial rules, data structures and known limitations. [The curation queue](CURATION_QUEUE.md) is generated from the records.
- Terrain is rendered from Mapzen Terrain Tiles (Terrarium elevation data via AWS Open Data), with SRTM, GMTED2010 and ETOPO1 contributions. Coastline mask from Natural Earth 1:10m via world-atlas. The static hillshade images use spherical Mercator and cover a regional extent. Base geography is contemporary.
- Historical boundaries are schematic, drawn for this project. They show selected political relationships in the Levant, including contested reconstructions. They do not provide survey data or legal determinations.
- Original AI-generated scene illustrations represent periods and are reused across records. They are excluded from the source corpus. Fonts are Inter and Source Serif 4 via Fontsource. Interface icons come from Lucide.
