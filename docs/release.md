# Road Ready SD release checklist

## Connect Cloudflare once

1. Create a Cloudflare Pages **Direct Upload** project and use `main` as its production branch if prompted. The release workflow reads the actual production branch from the project and selects a different branch for preview. The Pages project name becomes part of its HTTPS address.
2. In the private GitHub repository, set the Actions variable `CLOUDFLARE_PAGES_PROJECT`. Put `CLOUDFLARE_ACCOUNT_ID` and a Cloudflare token with Pages Edit permission for the correct account in GitHub Actions **secrets**.
3. Keep the project free of Pages Functions and analytics. The app consists of static files and stores student progress on the device. The family URL is accessible to anyone who has it. Responses ask search crawlers to skip indexing.

[Cloudflare Direct Upload with GitHub Actions](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)

## Version each release

Set the intended release version in both npm files before merging the release. Run `npm version <version> --no-git-tag-version` to update `package.json` and `package-lock.json` together. When starting the Cloudflare workflow, enter the intended release version and the verified commit SHA. The workflow checks that version against the package files and built metadata before uploading, then checks the deployed metadata. Confirm the version in Settings under **About this build**.

## Device preview

Use **Actions → Release to Cloudflare Pages → Run workflow** and select workflow branch `main`. Enter the verified commit SHA from `main` and the intended version, then choose `preview`. This deploys to the stable `device-qa` preview alias and leaves the production branch untouched. Share the preview URL only with the learner and device tester. Use the stable alias for both sessions so Safari retains the same app origin and progress.

- **Session 1.** In Safari on the learner’s iPhone, use Share → Add to Home Screen. Open the app from the icon, wait for Settings to show offline readiness, and complete a lesson or practice activity without coaching. Use the baseline check from Progress before beginning recall testing. Record iPhone and iOS version, commit SHA, date, and any usability problems without recording the student’s name.
- **Session 2, 48–72 hours later.** Open the installed app in airplane mode. Resume an activity, verify the saved progress, and take the delayed recall check. For update verification, deploy a newer verified build to the same preview alias. Check that the update waits during a session, then apply it between activities and verify progress.
- **Backup check on a sample install.** Record an answer and complete a practice activity. Export backups to both iCloud Drive and On My iPhone. Verify both files from the Files app. Clear the sample installation’s website data, reopen it, and import the backup. Check the history, score and rewards against the snapshot, and resume a saved lesson or exam. Repeat the import while offline with the locally available file. A damaged backup must leave restored progress intact.
- **Source review.** Verify the curriculum explanations, distractors, practice forms and instructional art against the page references in the supplied manual. Record any excluded administrative topics and resolve material gaps before launch.
- **VoiceOver and keyboard.** On the physical iPhone, activate Skip to content from Learn and during an activity. Confirm the route and activity stay in place. Advance a lesson, move between exam questions, and continue a visual challenge. Confirm VoiceOver announces the current heading or feedback and the next swipe reaches the relevant controls. Repeat with an external keyboard and check reload and browser Back after using Skip to content.

The release workflow also opens the actual hosted URL in fresh Chromium and iPhone-profile WebKit sessions, waits for service worker control, reloads online, and relaunches offline with a saved lesson answer. Run the same check manually with `node scripts/verify-hosted.mjs https://device-qa.road-ready-sd.pages.dev`. HTTP checks alone cannot verify navigation through a service worker.

For a few seconds after a deployment, an edge can still serve the previous `index.html`, or serve `index.html` in place of a file it does not have yet. The service worker rejects both during installation, tries again for about eight seconds, and otherwise leaves the app online-only until the next visit. `tests/browser/half-deployed.spec.ts` reproduces that window.

CI uploads its tested build as an Actions artifact. The release workflow builds the selected commit, tests that output, and uploads it to Pages. It compares the hosted service worker and build metadata with the tested files before the hosted browser checks. On a browser test failure, look for the `playwright-failure` artifact on either workflow run.

When upgrading the preview from the worker deployed before #30, keep an existing preview tab open with a saved answer, deploy the new verified build, and trigger an update by focusing the tab or reopening online. Verify reload works while the update waits, apply the update between activities, then relaunch offline and resume the saved answer. Record the old and new SHAs and both browser results. The automated redirect-host regression reproduces that old worker, but does not replace this real-preview upgrade check or the physical iPhone sessions.

Record checks and the tested SHA in issue #14. Keep production gated on those checks unless the owner decides to launch without them.

## Dependency updates

Dependabot opens weekly grouped pull requests for npm packages and GitHub Actions, labelled `dependencies`. They go through the same review, CI and browser tests as any other change, and are never merged automatically. CodeQL analyses `javascript-typescript` and `actions` on every pull request to `main` and weekly, while the dependency review blocks pull requests that introduce dependencies with a moderate or higher severity advisory. The Cloudflare deploy step pins `cloudflare/wrangler-action` to a full commit SHA; Dependabot keeps the pin current.

## Publish or roll back

Run the workflow manually with the approved SHA and version, and select `production`. Set the workflow's checks input to `completed` when the iPhone and content checks were done for this commit. Choose `skipped by owner` only when the owner has decided to launch without them. The run summary records the choice, and production stops on `not recorded`. CI builds and tests the exact commit, uploads an artifact, and deploys to the project's production alias. Verify the run summary, public URL, no-index header, and Home Screen launch. Export the learner's backup from the preview before switching to the production URL. Restore it from Settings on production so the learner can continue with the same progress.

For a rollback, use the last verified production deployment in the Cloudflare dashboard or rerun the release workflow with that commit SHA and its recorded version when the build includes version metadata. Retain its GitHub Actions build artifact and record which commit is live. A rollback keeps the same production origin.

## iOS Simulator checks

The **iOS Simulator** workflow runs Safari on an iPhone 16 with iOS 18.5 on a macOS runner. It runs on pull requests that change the app or test workflow. You can also run it manually from GitHub Actions after it lands on the default branch. The job builds the selected revision, checks service-worker control, and plays a Story Mode trip across a Safari reload. On builds with version metadata, it also checks the build ID in Settings.

Open the workflow run and download the `ios-safari-simulator` artifact for the Safari screenshot and Appium logs. The physical iPhone checklist above tracks device acceptance such as Save to Files, VoiceOver, and audio playback.
