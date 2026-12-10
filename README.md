# GTA VI Collectible Checklist

A mobile-first, unofficial companion for tracking collectibles while playing GTA VI. Quickly find nearby items, mark them collected, and see what remains without interrupting gameplay.

## Project goals

- Fast, thumb-friendly navigation and search; phone-first at 402px, with responsive desktop support.
- Dashboard, category checklists, region filters, and persistent progress.
- Verified collectible locations and optional spoiler-safe hints.
- Interactive map with shared checklist progress in the initial roadmap; offline support and multiple profiles later.

## Development

Lightweight static web app (plain ES modules, no framework or bundler), local browser storage, DreamHost hosting; no account or backend.

```sh
npm ci
npm run lint && npm test && npm run build
npm run serve   # http://127.0.0.1:8790/
```

Deployment and secrets: [docs/deployment.md](docs/deployment.md). Catalog format and sources: [docs/catalog.md](docs/catalog.md). Map, tiles and calibration: [docs/map.md](docs/map.md).

Third-party: Leaflet 1.9.4 (BSD-2-Clause, `src/vendor/leaflet/LICENSE.txt`); GTADB map tiles and landmark positions (CC BY 4.0, https://map.gtadb.org).

- [Project backlog (#1)](https://github.com/levitatedd/gta6-collectible-checklist/issues/1)
- [Working rules for Claude](CLAUDE.md)
- `main`: production; `staging`: integration and testing.

Unofficial fan project; not affiliated with Rockstar Games or Take-Two. Do not assume collectible counts or locations until verified. Use original or appropriately licensed assets and attribute sources.

## Hosting and initial collection

DreamHost URLs: `gta6.mikethoene.com` (main), `gta6.mikethoene.com/staging/` (staging). Subdomain provisioning is underway; deployment credentials and live verification are pending. See #5.

Randy's car list is the first collection (#12). Starting reference: [IGN static car locations](https://www.ign.com/wikis/gta-6/Randy%27s_Car_List_-_Static_Car_Locations). Interactive map (#8) uses Leaflet with a permitted base map and independent marker data.

Deployment isolation: main publishes to the configured site root; staging publishes only to its staging/ child. Production upload must exclude and preserve staging/ even during cleanup. Build with the appropriate base path (/ or /staging/), use branch-specific version.json checks, and namespace browser storage and any service worker caches/scopes by environment because both URLs share one origin. Never let a production service worker control staging; test this explicitly or defer service workers. Use a dedicated DreamHost site user and repository Actions secrets SFTP_HOST, SFTP_USER, SFTP_PASSWORD, SFTP_PATH and SFTP_KNOWN_HOSTS (verified SSH host key). Do not expose credentials.
