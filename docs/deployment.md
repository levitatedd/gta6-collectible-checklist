# Deployment (DreamHost)

The site is static: `scripts/build.mjs` copies `src/` into a build folder and stamps the environment, version and build. GitHub Actions (`.github/workflows/deploy.yml`) uploads it to DreamHost over SFTP.

| Branch | Environment | URL | Server folder |
|---|---|---|---|
| `main` | production | https://gta6.mikethoene.com/ | `SFTP_PATH` |
| `staging` | staging | https://gta6.mikethoene.com/staging/ | `SFTP_PATH/staging` |

Pull requests only run **Checks**. A push to `staging` or `main` runs Checks, then **Upload to DreamHost**.

## Repository secrets

Set under *Settings → Secrets and variables → Actions*. Never print or commit their values.

| Secret | Value |
|---|---|
| `SFTP_HOST` | The DreamHost server name for the site user (or the domain). A bare hostname; `sftp://` and `user@` are stripped if pasted. |
| `SFTP_USER` | The dedicated site user (`levitate_gta6`). |
| `SFTP_PASSWORD` | That user's password. |
| `SFTP_PATH` | Absolute production web root, e.g. `/home/levitate_gta6/gta6.mikethoene.com`. Must be inside `/home/SFTP_USER/` and must not be the `staging` folder. |
| `SFTP_KNOWN_HOSTS` | The server's SSH host key line(s) in `known_hosts` format. |

If any secret is missing, the deploy job **skips the upload with a warning** (shown in the run summary) instead of connecting without verification. Checks still run and pass, so development is never blocked on it. Once the secret is added, re-run the latest `staging` workflow run (or push to `staging`).

### Getting SFTP_KNOWN_HOSTS

Host key verification is always on (`StrictHostKeyChecking=yes`, `sftp:auto-confirm no`). To create the secret:

```sh
ssh-keyscan -t ed25519 SERVER.dreamhost.com > known_hosts_line
ssh-keygen -lf known_hosts_line        # shows the SHA256 fingerprint
```

Compare the fingerprint with one obtained another trusted way, for example by logging in over SSH from your own computer (`ssh-keygen -lf ~/.ssh/known_hosts -F SERVER.dreamhost.com`) or from DreamHost support. Paste the whole line into the secret. If DreamHost rotates the key, deploys fail with a host key error until the secret is updated.

## How a deploy works

1. **Check the deployment settings.** `scripts/deploy-target.mjs` works out the destination and refuses anything outside `/home/SFTP_USER/`, any `.`/`..` segment, shell characters, or a `SFTP_PATH` that already ends in `staging`.
2. **Verify the host key.** The secret is written to a private known_hosts file; the job fails if it holds no key for `SFTP_HOST`. Every lftp connection uses `ssh -o StrictHostKeyChecking=yes` against that file.
3. **Connection smoke test.** Opens the web root over SFTP and lists it.
4. **Record the other environment's `version.json`** (production when deploying staging and the reverse).
5. **Build** with `.github/scripts/app-version.sh` (version) and `.github/scripts/changelog.mjs` (What's new), for the branch's environment.
6. **Upload** with `lftp mirror --reverse` (new and changed files only; nothing on the server is deleted). Production additionally passes `--exclude ^staging/`, so the staging site is preserved even if cleanup is added later. Staging uploads only inside `SFTP_PATH/staging`.
7. **Check the live site** over HTTPS: `version.json` must report this build and environment, and the page, script and stylesheet must answer 200.
8. **Check the other environment was left alone:** its `version.json` must be byte-for-byte what it was before.

Both deploys share a concurrency group (`dreamhost-gta6-web-root`), so a production and a staging upload never run at the same time.

## Same-origin isolation

Production and staging share the origin `https://gta6.mikethoene.com`, so:

- **Asset paths** are relative everywhere (`css/app.css`, never `/css/app.css`). The build fails if a root-relative URL appears in the app's HTML, CSS, JS or JSON.
- **Browser storage** keys are prefixed by environment (`gta6cc.production.*`, `gta6cc.staging.*`, `gta6cc.dev.*`), stamped at build time. The browser checks verify that progress saved on one does not appear on the other.
- **Service workers** are not used yet (#9). When added, the staging worker must be scoped to `/staging/` and the production worker must not control `/staging/`; test this before shipping.

## Local commands

```sh
npm ci
npm run build                          # dev build into dist/
npm run serve                          # http://127.0.0.1:8790/
node scripts/build.mjs --env staging --version 0.1.0-staging --build 0123456789ab --out dist/staging
```

## Service worker (#9)

Each environment ships its own `sw.js` (production at `/sw.js`, staging at `/staging/sw.js`); the production worker never handles `/staging/`. A deploy changes the worker's content hash, so open apps show **Update ready** and switch when the player reloads. `sw.js` must be served `no-cache` (the `.htaccess` rule for `.js` does this). To switch offline support off in an emergency, delete that environment's `sw.js` over SFTP; see `docs/pwa.md`.
