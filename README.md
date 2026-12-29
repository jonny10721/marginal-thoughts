# Marginal Thoughts

A little room to think. A small, private writing app meant to be easier to open than a feed.

It is a static web app with no server and no accounts. Entries are stored in IndexedDB, in the browser or Home Screen app where they were written, and are never sent anywhere.

## Put it on an iPhone

1. Open the app's address in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the new icon and write there.

Safari and the Home Screen app keep separate storage, so writing done in one doesn't show up in the other. Removing the Home Screen app deletes its entries.

## Backups

**Settings → Save a backup** makes a JSON file, which on an iPhone goes through the share sheet (choose **Save to Files**). **Restore from a backup** only adds entries. It never replaces or removes one that is already on the device. Backups are plain text, not encrypted. Home mentions backups once five entries have changed since the last one.

**Settings → Save as text** makes a readable copy of everything. It can't be restored, so it isn't a backup.

## Develop

Needs Node 22 or later.

```sh
npm install
npm run dev        # local server
npm test           # tests
npm run build      # type check and production build, in dist/
npm run preview    # serve the production build
```

- `src/lib` holds plain logic. `entrySession.ts` is autosave, `backup.ts` is export and import.
- `src/db` is the only code that touches storage. Schema changes go in the `upgrade` steps in `database.ts`.
- `src/data` holds the prompt library and its categories.
- `launchImages.ts` draws the images iOS shows while the app opens. A phone with a new screen size needs a line there.
- Timestamps are Unix milliseconds.

## Deploy

Pushing to `main` runs the tests and publishes to GitHub Pages through `.github/workflows/deploy.yml`. Set it up once: in the repository's **Settings → Pages**, choose **GitHub Actions** as the source.

Asset paths are relative, so the app works under any repository name.

An installed app picks up a new version in the background, then offers **Update to the new version** on Home.
Changing the site's address (a new repository owner or a custom domain) gives the app new, empty storage, so make a backup first.
