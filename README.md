# Home 5×5

Home 5×5 is an offline strength-training journal for two Cortex adjustable dumbbells and a flat bench. Workouts A and B alternate whenever you save a logged session. Monday, Wednesday and Friday are suggested training days. Missing a day leaves the sequence where you left it.

## Review the private preview

1. Open the private preview link from this Codex task. Its first screen is marked **Demonstration data**.
2. In **Today**, open an exercise guide using the chevron. Select **Start workout**, advance past the general warm-up, and try a calibration test.
3. Choose **Comfortable** to accept the test. On a calibrated exercise, select **Complete set** to start rest. Try **Pause**, **Resume**, **Skip** or **+30 sec**. You can edit or undo a recorded set.
4. Open **History** to inspect demo sessions, records and progression. Open **Progress** for charts, bodyweight and photo comparisons. In **Settings**, try backup and restore.
5. To try a fresh start, select **Settings → Open an empty preview**. This uses a separate local database. Use sample information during preview. You can carry real data forward only by explicitly importing a backup.

## GitHub Pages after approval

The intended project repository name is **home-five**. The production build uses that repository path. The private preview belongs to this Cloud task and uses a separate origin.

1. Sign in to GitHub in Safari. Open the approved pull request in **home-five**, review its changes and check that **Verify and publish Home 5×5** passes.
2. Open the repository’s **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions**. If **Settings** is hidden on iPhone, swipe the repository tab bar or use Safari’s **Request Desktop Website**. Repository admin access and a plan that supports Pages for the repository’s visibility are required.
3. Merge the approved pull request to **main**. In **Actions**, open **Verify and publish Home 5×5** and check both **verify** and **deploy**. If Pages was enabled after merging, use **Run workflow → main**.
4. Open the address shown in the completed **deploy** job or under **Settings → Pages**. Keep this address for future updates. The deployment URL can only be confirmed after a successful run.

## Install on iPhone

1. Open the verified GitHub Pages address in **Safari**. Keep the page open while the initial app files download.
2. Tap **Share → Add to Home Screen**. If the option is hidden, scroll down the share sheet or tap **Edit Actions**. Where available, turn on **Open as Web App** and tap **Add**.
3. Launch **Home 5×5** from the Home Screen while connected. Wait until the app displays **Offline ready**. The Home Screen installation can use a separate storage container from Safari, so use the icon for your training and check readiness there.
4. Turn on **Airplane Mode** and turn off Wi-Fi if it stayed on. Quit the Home Screen app and reopen it. Open an exercise guide and start a test workout.
5. Record a set or calibration test, quit the app, and reopen it while still offline. Confirm the unfinished workout and recorded data return. Use **Discard workout** to remove the test without advancing the workout sequence.
6. Turn off Airplane Mode. Export your first backup after recording real data.

If the Home Screen menu or offline check fails, verify that the address opens in Safari over HTTPS and that the app reached **Offline ready** before disconnecting. Browser or device storage can be cleared by iOS or by removing the web app. A backup in Files is the way to recover.

## Backups on iPhone

1. In the Home Screen app, open **Settings → Backup & restore**. Turn on **Include progress photos** if you want them in the file.
2. Tap **Export backup**. In the share sheet choose **Save to Files**, select **On My iPhone** or **iCloud Drive**, then tap **Save**. If Safari downloads the file instead, locate it using Safari’s downloads control or the **Downloads** folder in Files.
3. Verify the file in Files, then tap **I saved the file** inside Home 5×5. The date in Settings records your confirmed save. The reminder becomes due after seven days. iCloud syncing follows your Files settings.
4. To restore, tap **Import backup**, select the JSON file in Files, read the preview counts, and tap **Replace data**. Export the current installation first if you want a recovery copy. A backup with photos excluded restores with an empty photo library.
5. Backup export and import can work offline. If a file is in iCloud Drive, make sure it has already been downloaded to the device.

## Use and update the app

- Stop an exercise when pain or technique is a concern. Return recommendations adjust training targets. If you are returning from illness or injury, use **Defer training** or the conservative option according to your readiness.
- Calibration uses controlled tests so you can settle on a starting load. A calibration session uses reduced volume for calibrated lifts. Tests and warm-ups never count toward personal records.
- Workout time excludes pauses. If the system suspends Safari, timestamp-based rest resumes at the correct time. Sound depends on browser support and the app being active.
- Export a current backup before updating. Keep the same Pages address. While online, reopen the Home Screen app and wait for **Update app**. Save or discard an outstanding workout before applying the update. The service worker replaces cached assets and retains the IndexedDB journal. Once updated, confirm your latest workout and **Offline ready**.
- All ordinary workout and photo storage is local. Photos are resized to a maximum edge of 1,600 pixels and saved as JPEG for offline comparison. Backups can contain sensitive photos and workout data. Manage who can access the chosen Files location.

## Source and tests

Requires Node 24. The application and build have no package dependencies. Browser tests use Playwright and Chromium.

```sh
npm test
npm run build
npm install --no-save --package-lock=false playwright@1.57.0
npx playwright install chromium
npm run test:browser
npm run preview -- --production
```

Open the local build at `http://localhost:3000/home-five/`. For the demo build, run `npm run build:preview` followed by `npm run preview`, and open `http://localhost:3000/`. Running a server and configuring GitHub Actions locally needs a computer or Cloud workspace. Your iPhone can handle GitHub approval and Pages settings in Safari and all normal training and backup tasks.

The automated browser suite uses Chromium. It covers a production-path install and offline reload on a mobile-sized viewport, calibration and timer recovery, set editing, cancellation, IndexedDB migration and concurrent-write protection, backup import/export and invalid files. Verify Home Screen installation, Safari storage behavior, Files sharing and audible rest alerts on a physical iPhone.

## Maintain the program

- **Equipment** and allowed increments are defined in `src/equipment.ts`.
- **Exercises and program templates** are in `src/program.ts`. Each exercise has a stable exercise ID. Each workout slot has a separate stable prescription ID.
- **Calibration, progression, return recommendations and workout lifecycle** live in separate modules. Adjust these rules with tests in `tests/engine.test.ts`. Use `src/guides.js` for the local, original technique diagrams and instructions.
- **Historical records** carry their own prescription, program version, set logs and calibration results. Preserve IDs for compatible changes and issue a new program version for altered prescriptions. If an altered prescription needs distinct progression history, assign it a new slot ID. Preserve the old definitions for chart and history compatibility when extending the app.
- **Versioning** lives in the state schema, IndexedDB schema and backup envelope. Bump the relevant versions when a schema changes, add an atomic upgrade in `src/storage.js`, and extend the backup reader and migration tests. The current database migration wraps a v1 journal snapshot in a revisioned record without dropping user data.
- **Production** is generated into `dist/`. The app manifest uses relative URLs and the service worker precaches the entire versioned build. The separate `dist-preview/` build contains demo data and uses distinct databases. Neither generated folder is required in the source repository. Avoid changing the deployed origin or path for routine releases.
