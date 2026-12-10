# GTA VI Collectible Checklist

A mobile-first, unofficial companion for tracking collectibles while playing GTA VI. Quickly find nearby items, mark them collected, and see what remains without interrupting gameplay.

## Project goals

- Fast, thumb-friendly navigation and search; phone-first at 402px, with responsive desktop support.
- Dashboard, category checklists, region filters, and persistent progress.
- Verified collectible locations and optional spoiler-safe hints.
- Interactive map with shared checklist progress in the initial roadmap; offline support and multiple profiles later.

## Development

Proposed architecture: lightweight static web app, local browser storage, DreamHost hosting; no account or backend for the MVP. Implementation and hosting are not set up yet.

- [Project backlog (#1)](https://github.com/levitatedd/gta6-collectible-checklist/issues/1)
- [Working rules for Claude](CLAUDE.md)
- `main`: production; `staging`: integration and testing.

Unofficial fan project; not affiliated with Rockstar Games or Take-Two. Do not assume collectible counts or locations until verified. Use original or appropriately licensed assets and attribute sources.

## Hosting and initial collection

Proposed DreamHost URLs: `gta6.mikethoene.com` (main), `gta6-test.mikethoene.com` (staging). Provisioning is pending owner confirmation and hosting access. See #5.

Randy's car list is the first collection (#12). Starting reference: [IGN static car locations](https://www.ign.com/wikis/gta-6/Randy%27s_Car_List_-_Static_Car_Locations). Interactive map (#8) uses Leaflet with a permitted base map and independent marker data.
