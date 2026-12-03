# Road Ready SD · v0.4.0 health audit

**Baseline** `4960a8a5867e187137a51c17b0283747391896ca`, December 2, 2026. Continue feature development. Address the backup replacement race before extending restore or multi-device work. The static, local-first design fits this application. There is no prior comparable health score.

## Scope and score

199 tracked files, including 68 under src, 47 test/fixture files, 5 scripts, 3 workflows and 8 documents under docs. Start in App.tsx for routing, then features and study for learner actions. State transitions write through one IndexedDB transaction and BroadcastChannel refreshes other tabs. The curriculum supplies stable concept IDs and revisions. Backups cross the file trust boundary, and the service worker handles a build-specific offline cache. There is no server, account system, AI inference, payment path or database service to audit.

| Area | Weight | Score | Confidence and evidence |
|---|---:|---:|---|
| Architecture | 20 | 85 | High. Feature registry, separate state transitions and versioned curriculum. Cross-tab mutation contracts vary by feature. |
| Maintainability | 20 | 80 | Medium. Typed state and small feature modules. Backup history, activity keys and UI transitions must stay consistent across releases. |
| Testing | 20 | 85 | High. Unit transitions, restore compatibility, two browser profiles, real Safari simulator workflow. Baseline units missed teaching transitions in the backup round trip. |
| Security and supply chain | 15 | 75 | Medium. Local learner data, React text rendering, file size and schema checks, read-only CI. All 74 locked package entries have integrity hashes. Advisory reachability and mutable action tags limit assurance. |
| CI/CD | 10 | 80 | High for workflows. Deterministic install, failure artifacts, independent browser and simulator jobs, manual main-only deployment, hosted smoke. Main branch API reports unprotected. |
| Reliability | 5 | 75 | High. Atomic updates, stale session checks, offline repair and rollback. Existing-save replacement lacks a transaction conflict check (#84). |
| Performance | 5 | 75 | Medium. Manual text is lazy-loaded. Entry JS is 571 kB minified / 173 kB gzip. Known render-path cost at long streaks (#85). |
| Developer documentation | 5 | 85 | Medium. README, curriculum reviews, recovery and device acceptance directions. No tracked agent policy. |

Weighted baseline **81.0/100**, 100/100 weight assessed. Scores are judgments. No score increase assumed for this open audit PR.

## Review coverage and limits

- **Application and state.** Reviewed hash navigation, lesson/group progression, exam submission, readiness and due dates, rewards and streaks, feature entry points, challenge/flashcard checkpoint versions, story progression, profile and audio preferences, backup boundaries, IndexedDB and worker update/cache recovery. Profile data can leave the device through an explicit file export. This app has no server-side authorization requirement.
- **Accessibility.** Skip link and route focus, answer feedback, flashcard inert faces, reduced motion, manual images and mobile controls have code and browser-test evidence. Simulator and WebKit do not certify VoiceOver, contrast in every state or physical device usability. Existing issue #14 tracks device acceptance.
- **Content and assets.** Used the project validator for 187 cited concepts and objectives, 508 prompts and three disjoint 25-item exams. Sampled source mapping, figures and reader paths. Binary files, generated dist, node_modules and line-by-line editorial verification of driving rules were excluded. The validator is structural evidence.
- **Delivery and governance.** Reviewed CI, simulator and release jobs, event filters, checkout credentials, repo permissions, artifact paths and manual rollback. Release checks Cloudflare Direct Upload configuration; prior baseline run 46887329076 passed. Branch protection detail returned 403; rulesets endpoint reported a plan restriction. Do not assume an enforced reviewer gate. No paid checks or settings changes. Existing deployment remains a separate manual decision.
- **Supply chain.** Lockfile declares MIT, Apache-2.0, MPL-2.0, ISC and BSD-3-Clause metadata. Reviewed first-party dependency use, header settings, package scripts and workflow secret scope. No independent license adjudication, historical secret scan or assurance of zero vulnerabilities. Local npm advisory endpoint DNS failed. CI now checks high/critical production advisories. Dev-only advisory review remains a limitation.
- **Regression prevention.** Prefer behavior checks over repository-wide coverage or bundle thresholds. Native coverage includes only loaded matching TS modules; TSX and unimported code fall outside the denominator. The build warns about bundle size, but no target-device latency measurement justifies a splitting mandate. No lint script is defined.

## Remediation for Sol

| Order | Finding | Evidence and acceptance |
|---|---|---|
| 1 | [#84](https://github.com/dthktttyfy-hub/Driving-study-guide/issues/84) · P2 · M | Backup.restore skips the conflict check when replacing an existing save. Compare the confirmed state inside the transaction and preserve an intervening tab's write. Static control-flow evidence. |
| 2 | [#85](https://github.com/dthktttyfy-hub/Driving-study-guide/issues/85) · P2 · S | studyStreak walks overlapping days for every date. Five-run median on local Node 26 for 90/365/730 consecutive days was 1.07/15.02/56.55 ms. Preserve calendar semantics and demonstrate improved scaling. |

The issues can proceed independently. Reviewed prior backup/reward issues and open story work before filing. Two new P2 findings, zero confirmed P0/P1 findings. No prior audit baseline for recurrence. Target milestone is **Astra Audit v0.4.0**.

## Validation and changes

| Check | Baseline | Audit |
|---|---|---|
| TypeScript, content validation, Vite/PWA build | Passed | Passed; same 63 precache files and bundle warning |
| Node unit tests | 51 passed | 52 passed; grouped lesson export/import at each teach, answer and advance checkpoint, final score and history |
| Scoped native coverage (lines/branches/functions) | 96.98/90.44/91.61% | 98.43/91.34/95.10% |
| Local browser and advisory queries | Preview listener denied; registry DNS unavailable | Use hosted exact-head checks; both require services unavailable locally |
| Workflow syntax and scope | Read-only CI and manual release | YAML parse passed; 25-minute verification timeout, stale PR cancellation, production advisory check. No deployment trigger changed. |

Local Node 26.13.0, npm 11.20.0, existing lockfile-matched installed dependencies. Hosted CI performs a clean npm ci on Node 24. Independent reviewer should check the PR's current head and linked run before approval.

## Completion matrix

| Criterion | Evidence/status |
|---|---|
| Isolated baseline, inventory, initial checks | Complete; signed upstream commit and identical tree verified |
| Review areas and exclusions | Complete at scope above; physical-device and scanner limits explicit |
| Verified, deduplicated findings | Complete; #84 and #85 |
| Tests and quality improvements | Complete; grouped restore test and CI changes |
| Repeat checks | Local applicable checks complete; hosted browser/advisory results in PR verification record |
| Diff and sensitivity review | Four intended paths: this report, state, one test and CI. Runtime tree unchanged. |
| Scorecard and handoff | Complete; report, issue acceptance criteria and state |
| Milestone assignments | Verify both issue milestone fields against user-selected title |
| Branch and independent PR | See state and PR verification record |
| Exact-head checks | See PR verification record; previous main CI run 46887298665 is baseline evidence only |
| Final scope | Remains open wherever a required item lacks verification |
