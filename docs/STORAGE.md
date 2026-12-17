# Fast retrieval, offline availability, and free storage

## MVP: no live database

The read-mostly curriculum is small enough to ship in the application and extension. Catalog lookup uses an in-memory Map. Reviewed executable runners are ES modules in the release; no database request, model call, GitHub API call, or NeetCode fetch happens on a learning run. Recent computed traces use a bounded four-entry session cache keyed by runner version, problem, approach and canonical input.

IndexedDB stores named scenarios and progress, not duplicate copies of every animation frame. A scenario contains a schema version, runner version, problem ID, approach ID, input, name, notes and optional questionnaire answers. Reopening it runs the installed algorithm again. This scales with the useful reusable material rather than the duration of playback. Older/newer runner versions can change teaching traces; backups preserve the recipe, not an executable historical engine.

The extension includes every file locally, and therefore does not depend on any host for offline playback. A website's service worker caches the whole versioned release and marks offline readiness only after installation succeeds. Build manifests include SHA-256 file hashes for reproducibility and distribution checks. Device storage is not a backup: deletion, eviction, profile changes or hardware loss remain possible. Exported JSON and archived extension releases provide portable recovery.

The offline installer downloads with cache reload and checks each asset against the release's SHA-256 digest before marking the cache complete. Cache names include the registration scope so two projects on the same GitHub Pages origin do not clear one another's data. Navigation uses the cached release shell; a new release waits until the learner chooses **Update available**, which saves progress and reloads under the new controller. This avoids mixing fresh HTML with an older cached script bundle. The in-memory teaching trace currently keeps bounded complete snapshots; delta/checkpoint encoding is a future memory optimization, while saved lessons already store only compact recipes.

While a questionnaire or note is being edited, the UI shows a saving state, stages a synchronous device-local pending draft when localStorage is available, and commits it to IndexedDB after a short debounce. Visibility/page-exit handlers also attempt a flush. On startup, a newer pending draft is recovered before rendering. This reduces loss on quick reloads but does not make device storage indestructible.

## Community writes

Start with a public GitHub repository, schema-validated example files, issues, pull requests and reviewed releases. This supplies version history, moderation and rollback without operating a public write API. Consumers download a release, not hundreds of individual GitHub API requests. A user does not need a GitHub account to run the app or import a passive contribution.

Executable code is bundled after review. Passive input scenarios can be imported immediately, provided the installed release already supports their problem/approach. Unknown versions or algorithms are rejected with an update message. Community exports include notes and answers; the UI tells users to review those before sharing. Nothing is uploaded automatically.

## Free deployment options

1. Local Node server + unpacked extension: zero hosting cost, no account required.
2. GitHub Pages for a public educational static site + repository PRs: free within limits (including a documented soft bandwidth limit). Use the included Pages workflow after enabling GitHub Pages → GitHub Actions in your own repository.
3. Cloudflare static hosting as an alternative/mirror. The application uses relative paths, so it also works under a repository subpath.

Keep a complete offline extension archive available in releases. A static host outage then affects first-time web downloads, rather than installed users' algorithm execution.

## When paid infrastructure becomes useful

Prices checked 16 December 2026 in USD; usage, taxes and product terms can change.

| Service | Free starting option | Paid starting option | Use it for |
| --- | --- | --- | --- |
| Cloudflare Workers | Free limited usage | From $5/month plus usage | A submission/moderation API, rate limiting, optional sync |
| Supabase | Free limited database/auth; inactive projects can pause | Pro from $25/month plus usage | Accounts, cross-device progress, moderation tables |
| GitHub Pages | Public-repository hosting within limits | No paid database included | Static app and catalog distribution |

Sources: https://developers.cloudflare.com/workers/platform/pricing/ ; https://supabase.com/pricing ; https://supabase.com/kb/faqs/platform/free-postgres-for-side-projects ; https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits .

A hosted database is useful for synchronization and community workflows, not necessary to make these150 problems fast to retrieve. Do not put a server, authentication, or a free-tier database that may pause on the critical path to opening a lesson. No provider can honestly promise that a free online endpoint is always available.
