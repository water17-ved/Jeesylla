# PCM Checklist

A responsive Physics, Chemistry and Mathematics syllabus tracker built with React, TypeScript and Vite.

## Included features

- Subject-wise checklist with search, filters, expandable units and custom topics
- Progress analytics for overall and subject completion
- Per-topic High / Medium / Low priority settings
- Revision planner with a spaced-review reminder sequence (1, 3, 7, 14 and 30 days)
- Local progress persistence with a last-known-good backup and corrupt-data recovery copy
- Optional Google Drive save and restore
- Light and dark themes

## Run locally

This project uses the Bun lockfile (`bun.lock`). Install Bun, then run:

```bash
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Vite.

## Production build

```bash
bun run lint
bun run build
```

The deployable static site is generated in `dist/`.

## Deploy to GitHub Pages

1. Put the contents of this project folder in the root of your GitHub repository. The `.github/workflows/deploy.yml` file must be at `.github/workflows/deploy.yml` in the repository root.
2. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main` or `master`, or manually run the **Deploy PCM Checklist to GitHub Pages** workflow from the Actions tab.
4. Wait for both the build and deploy jobs to complete successfully.

Vite is configured with relative asset paths so the same build can be hosted at the repository Pages URL.

## Saving and reload behaviour

Checklist changes are written synchronously to browser local storage after each state update. The app keeps a previous valid snapshot as a recovery backup and preserves malformed primary data separately if recovery is needed. Browser storage is local to that browser profile and device; use Google Drive save/restore to move progress between devices.

Google sign-in state may remain remembered by Firebase after a page reload, but Google Drive API access tokens are held only in memory for security. If the page is reloaded, reconnect Google before using Drive sync. Local checklist progress remains available without reconnecting.

## Configuration

The Firebase app configuration is in `firebase-applet-config.json`. Google Drive saving requires the Firebase/Google OAuth project to be configured for the deployed domain and the Drive API enabled. See `.env.example` for the environment variables used by the project.


## Automatically extract uploaded ZIP files

The repository also includes `.github/workflows/unzip-uploads.yml`.

- A push to `main` or `master` extracts newly added or updated tracked `.zip` files.
- To extract all tracked ZIP files manually, open **Actions → Extract Uploaded ZIP Files → Run workflow**.
- Each archive is extracted into a sibling folder with the same name (without `.zip`).
- The workflow commits the extracted files back to the repository.

For the workflow to push extracted files, keep **Settings → Actions → General → Workflow permissions** set to allow read and write access. The workflow also declares `contents: write`.


## Important: prevent a GitHub Pages white screen

Do **not** publish the repository root or the raw `src/` folder as a Pages site. The source `index.html` points to TypeScript/JSX for Vite's development server; production must use the compiled files in `dist/`.

1. Open **Repository → Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions** (not “Deploy from a branch”).
3. Open **Actions → Deploy PCM Checklist to GitHub Pages** and run it manually once.
4. Confirm the **build** and **deploy** jobs both finish successfully.
5. Open the deployment URL and hard-refresh it.

The deploy workflow also runs after a successful ZIP extraction workflow. This matters because GitHub does not start a second push-triggered workflow for commits made using the default `GITHUB_TOKEN`.

The build now checks that the generated `dist/index.html` references a bundled JavaScript file before deploying. The TypeScript config also includes Node types so the `process.env` references in `vite.config.ts` are type-checked correctly.
