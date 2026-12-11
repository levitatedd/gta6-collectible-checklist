# atlasVI brand assets

The public name is **atlasVI** (lowercase "atlas", uppercase "VI"); tagline **Explore. Collect. Complete.** The repository, DreamHost URLs, storage keys and collection names keep their existing names, so nobody's saved progress changes. Tracked in #35.

## Provenance

Mike supplied the four finalised files on #35 (2026-12-10). They are the project's own branding, not Rockstar artwork, and the app stays clearly unofficial. The map in `logo-full.png` is stylised branding, not verified geography; never use it for marker positions.

| Original | Where it lives | Used for |
| --- | --- | --- |
| `favicon.svg` (viewBox 512×512) | `src/img/brand/favicon.svg`, unchanged | Browser tab icon, manifest `any` icon |
| `logo-wordmark.svg` (viewBox 357×90) | `src/img/brand/logo-wordmark.svg`, unchanged | Header wordmark |
| `icon-512.png` (512×512, transparent corners) | `src/img/brand/icon-512.png`, unchanged | Manifest icon |
| `logo-full.png` (1536×1024, transparent, 2.1 MB) | `assets/brand/logo-full.png`, not shipped | Source for the Home hero logo |

`tests/unit/brand.test.mjs` pins the SHA-256 of each original so an accidental edit fails the tests.

## Derived files

`python3 tools/brand-assets.py` (Pillow) regenerates these from the originals into `src/img/brand/`:

- `logo-full-640.webp`, `logo-full-1024.webp`, `logo-full-1536.webp`: the hero logo, WebP quality 88 with lossless alpha (78–307 KB instead of 2.1 MB). The page picks one with `srcset`.
- `icon-192.png`: manifest icon.
- `apple-touch-icon.png` (180×180): flattened onto the icon's own background (#170F25), because iOS fills transparent corners with black.
- `favicon-32.png`: PNG fallback for browsers without SVG favicons.
- `icon-maskable-512.png`: the touch-icon flattening at 512px, manifest `maskable` icon (the pin stays inside the 40% safe zone).
- `staging/icon-192.png`, `staging/icon-512.png`, `staging/icon-maskable-512.png`, `staging/apple-touch-icon.png`: the same icons with an amber STAGING band, used only by staging and dev builds (#9).

## Where the brand appears

- Header (`src/js/main.js`, styled in `src/css/brand.css`): wordmark plus the "GTA VI companion · unofficial" subtitle and the environment badge on staging.
- Home hero (`src/js/views/home.js`): full logo above the progress on phones, beside it on desktop. It replaces the old CSS sunset circle.
- `src/index.html`: page title, description, Open Graph names, favicons, touch icon and `manifest.webmanifest`.
- Page titles read "<view> · atlasVI".

All URLs are relative, so the same files work at `/` and `/staging/`. Installable/offline support (#9) is documented in `docs/pwa.md`: the build gives staging its own manifest name, `id` and STAGING-band icons (`src/img/brand/staging/`), and `icon-maskable-512.png` is the flattened icon for Android's adaptive masks.
