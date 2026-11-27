# Story evidence notes

> AgentBoard has since been renamed Entomatical; these notes keep the name used in the sources.

Research notes behind `story/data.js`. Written 15 November 2026 from the repositories' default
branches (blobless clones, history fetched to depth 400 per repo). Every quote below was copied from
the file or commit named next to it; trims are marked with "...". This file is for the owner to check.

Strength key: **strong** = a dated, quoted source for the point; **partial** = the source exists but
only shows part of the point, or the proof is observable rather than measured; **weak** = inference,
or one thin mention.

## Two corrections to the brief before anything else

1. **`arsandbox` is not the owner's oldest work.** Its April 2025 to May 2026 commits are upstream
   (Oliver Kreylos and documentation contributors). The owner's 193 commits in that repo all fall in
   July 2026. `ar-sandbox-archive` starts on 13 April 2026 ("Consolidate AR Sandbox repos into
   monorepo"). So the AR Sandbox repos say nothing about mid-2025.
2. **The only mid-2025 work in these repos is `touchdesigner-mcp-server`** (29 July to 15 August
   2025, then a gap to 21 February 2026). `writing-projects` starts 12 November 2025. Everything else
   starts in 2026. The "then" end of the story therefore rests on one repository; see the questions at
   the end.

## Timeline of first dated owner activity

| Repo | First owner commit seen | Notes |
|---|---|---|
| touchdesigner-mcp-server | 2025-07-29 | "TouDocV4": the name implies three earlier attempts |
| writing-projects | 2025-11-12 | Roo Code custom modes (`.roo/rules-co-author/...`) in the first commit |
| defense-mcp-server | 2026-02-21 | |
| bookingtrackers | 2026-03-07 (depth-limited) | 2,478 commits; history before the depth cut not seen |
| quest-card-pipeline | 2026-03-09 (v1) | v2 build from 2026-06-17 |
| ar-sandbox-archive | 2026-04-13 | |
| floatingsaunarenders | depth-limited (top-10 doc says April 2026) | |
| led-console | 2026-05-17 | |
| arsandbox (owner) | 2026-07-01 | |
| wled-touch-remote | 2026-09-14 | |
| agentboard | 2026-10-13 | |

## Lessons included on the page

### L1. Start with the plainest design that works, and cut what is not used

- **Struggle (strong).** 2025-07-29, touchdesigner-mcp-server `README.md` (commit 7f76183, "Add
  project origin story"): "I burned through an insane amount of tokens exploring increasingly complex
  solutions" (ChromaDB, SQLite3, Algolia, import pipelines). "Each iteration grew more complex, more
  sophisticated, and somehow... less functional." The direct TouchDesigner link "worked but data was
  garbage".
- **Change (strong).** Same day: "What if I just read the HTML files directly?" v1.0 is "Direct
  filesystem approach, no database needed" (initial commit b185cff README: "No database, just parse
  HTML on-demand"). Later the same rule appears as a written rule: defense-mcp-server 2026-03-12
  (1aba1ba) "Consolidated 94 MCP tools into 31 domain-grouped tools ... (zero capability loss, all 1802
  tests passing)"; agentboard `CLAUDE.md` rule 3 "Smallest working design ... Add a dependency only
  when a few lines cannot do the job."; led-console 2026-09-28 read-only "ponytail" simplification
  audit (99 findings, `.agents/teamwork/auditor_verification/audit_verdict.md`).
- **Candid note.** The lesson slipped. The 4 August 2025 "V2 architecture" brought an index back, and
  on 14 August 2025 (e733ff0) the search tool "was returning zero results" because of a "broken search
  indexer that was never synchronized with operator data". The dead index stayed in the npm package
  until June 2026.
- **Proof (partial, with real figures).** 2026-06-25 (9287770) v3.0.0: "drop dead 56 MB search index
  (tarball 83MB -> 22.8MB)". Defense MCP tools 94 -> 31 with 1,802 tests passing. Both are before/after
  figures from commit messages. There is no measure of whether the simpler designs saved time.
- **Applied in:** MCP servers, AgentBoard, LED Console. **Demo:** 10 (MCP servers).

### L2. A passing check is not proof; run the real thing before calling it done

- **Struggle (strong).** 2025-08-14, touchdesigner-mcp-server e733ff0 "v2.6.0: CRITICAL FIX - Search
  functionality completely restored": "search_operators tool that was returning zero results (was
  completely broken)" and "the core search functionality that was completely broken in previous
  versions". The v2.3.0 release a week earlier was titled "... and comprehensive testing".
- **Change (strong).** 2026-06-26, touchdesigner-mcp-server faff4cf: "NOT yet verified against a live
  TouchDesigner ... Kept on a feature branch; no version bump until verified." agentboard `CLAUDE.md`
  rule 5: "Evidence before \"done\". Every claim that something works cites the command or test that
  showed it." bookingtrackers `CLAUDE.md` invariant 1: "Honest numbers beat a green health check."
- **Proof (strong, observable).** 2026-06-26 c4d89e6, verified the same day against TouchDesigner
  2025.32820; it caught "td_list_network read result.children but the bridge returns result.nodes (so
  it always reported an empty network)" before release: the same class of bug as August 2025, caught
  this time. agentboard `docs/evidence/parity-win-2026-10-31/LESSONS.md` row 12: "Real bugs found only
  by the live runs, none by the tests that already existed ... \"checked with `npm test`\" alone would
  have marked four of these features done with the bugs in them." Supporting: netsec
  `scan-results/logging-remediation-20260913/INCIDENT-audit-feedback.md` (2026-09-14): "Passing those
  tests was insufficient evidence for safe live activation." (Not quoted on the page: it names a host.)
- **Applied in:** MCP servers, AgentBoard, BookingTrackers, Homelab NetSec. **Demo:** 2
  (BookingTrackers: the demo shows coverage and "unknown" instead of a green zero).

### L3. Keep one written source of truth, and never quote a number from memory

- **Struggle (strong).** 2026-04-22, floatingsaunarenders `AGENTS.md` ("Canonical dimensions"): a
  dimension "from memory shorthand produced a full ... composite, verify pass, and GPS-coords exhibit
  before the user caught" it. "The canonical doc says so on line 11–12 and warns \"Do not conflate the
  two figures\" — but the warning was never read." (Trimmed: the vessel, site and spec names are a
  competitor and a proposed site.) Repeat in another project: led-console 2026-09-20 ff57fae7: "Counts
  were written down in at least six places ... none of which agreed with the 565 the Pi is actually
  running."
- **Change (strong).** floatingsaunarenders `AGENTS.md`: "Open it with the Read tool. Do not quote
  from memory" and tag each value "`CANON | MEMORY | DERIVED | GUESS`". arsandbox `CLAUDE.md`
  (consolidated 2026-07-07): "This repo ... is the single source of truth ... Do not resurrect the
  split". led-console 2026-09-21 6ea7a8c6: "a second number in the repo drifts no matter what the comment
  above it says, and this one already had, three times in one evening." Both config values deleted;
  the device's own settings are the only record.
- **Proof (partial).** Figure: places the LED count was written, "at least six" -> 1. The commit also
  shows why it mattered: "the old 397 would have allowed 10.6 A on 565 pixels ... against an 8 A
  supply." The fallback now under-drives by construction. The LED Console demo uses 565 LEDs on a
  5.6 A supply, the values the device holds. No measure exists of drift after the change.
- **Applied in:** Floating Sauna, LED Console, AR Sandbox. **Demo:** 5 (LED Console).

### L4. Give every parallel agent its own worktree and its own running copy

- **Struggle (strong).** 2026-07-02, arsandbox `docs/INTO-THE-DEEP-HANDOFF.md`: "I mis-read those
  changes as an unrequested subagent injection and **stripped them**" (Hand Halos; restored in 603da37,
  commit 8c93e1f). 2026-07-14, arsandbox `CLAUDE.md`: "blind `pkill -x SARndbox` calls from parallel
  sessions repeatedly killed each other's apps."
- **Change (strong).** 2026-07-15, arsandbox 6501ca8 "named windows + per-worktree state isolation" and
  c1c261c etiquette: "NEVER kill by bare process name". From 2026-10-13 AgentBoard runs each card as a
  session in its own git worktree and branch. floatingsaunarenders `ORCHESTRATION.md` (2026-11-09):
  "Rules for every child: run in its own worktree only".
- **Proof (partial).** agentboard 2026-10-31 parity run used nine parallel workers (w1 to w9). Its
  lessons table has 13 rows; the only clash over shared state was a machine-wide ledger outside any
  worktree (row 9: "five other workers' windows kept claiming it"), fixed by testing on a scratch copy.
  This shows isolation holding for code, not a measured drop in collisions. Commit volume (agentboard
  900 commits in about four weeks per `docs/top-10-projects.md`) is not used as proof because the
  shallow clone cannot count merged task branches reliably.
- **Applied in:** AgentBoard, AR Sandbox, Floating Sauna, BookingTrackers. **Demo:** 3 (AgentBoard).

### L5. Write lessons and handoffs down so the next session starts where the last one stopped

- **Struggle (strong).** 2026-07-02, arsandbox `docs/INTO-THE-DEEP-HANDOFF.md`: "Root cause: I did
  not read the parallel-session handoff memory before editing shared files." The April canon mistake
  (L3) is the same failure: "the warning was never read".
- **Change (strong).** From 2026-04-26/27 floatingsaunarenders keeps a session-retrospective library
  (`.claude/retrospective/library/gates.yaml`: "2026-04-27 (havn) — G1-G7"; numbering reaches G281 by
  2026-10-05). A SessionStart hook injects its digest (`.claude/retrospective/README.md`). The same
  library exists in bookingtrackers and marrowmere. Handoffs: arsandbox `docs/CHATGPT-5.5-HANDOFF.md`
  (2026-07-07) "everything a fresh AI developer (or human) needs to pick up development of this project
  cold". agentboard `HANDOFF.md` "Read these, in order".
- **Proof (partial).** The stripped feature was restored from the handoff record the same day
  (8c93e1f). Rules seen again in a second project are promoted to a shared library (`SESSIONS_LOG.md`
  2026-09-27: "seen again in `led-controller` and moved to the global library"). Candid: the 2026-10-05
  log still records "Standing rules not re-applied", so written memory reduces repeats but does not
  stop them. No count of repeat mistakes over time exists.
- **Applied in:** Floating Sauna, BookingTrackers, Marrowmere, AR Sandbox, AgentBoard. **Demo:** none.

### L6. Have a second agent try to refute the work, not the agent that did it

- **Struggle (strong).** 2026-06-23, quest-card-pipeline `docs/audit/CODEBASE_AUDIT_REPORT.md`: "The
  project is not production-ready, and — more dangerously — its own signals say it is." `tsc` green,
  ~1,015 tests passing, tracker "done", yet the worker "crashes on boot", coverage "measures 89 lines /
  6 files (a vanity 98%)", `eslint .` "RED (410 problems, exit 1)". `docs/superpowers/plans/
  2026-08-13-progress-and-next.md`: "Tracker marked plans \"done\" while seams were broken."
- **Change (strong).** Same audit: "Every major/critical finding was re-checked by a second agent
  instructed to *refute* it." bookingtrackers 2026-09-21 completion run used separate verifiers ("A
  verifier must inspect and return findings. It must not regenerate or repair its subject.").
- **Proof (strong, with figures).** Audit: "43 were re-confirmed, 31 had severity adjusted, 2 were
  refuted and dropped." bookingtrackers postmortem M02: a worker's ".diff was manually summarized, with
  bare @@ markers and invented-looking placeholder hash strings ... Root rejected it and obtained a real
  diff." led-console 2026-08-25 67c63793 "nine adversarially-verified findings": "Surface constructions
  per frame drop 118->2 on Panel 01 (render 3204->1303us)". quest-card review 2026-09-09: `pnpm gate`
  (which includes lint and a worker smoke test) passes locally.
- **Applied in:** Quest Card, BookingTrackers, LED Console, AR Sandbox ("23 verified review fixes",
  dd9b813). **Demo:** none chosen (no demo shows review).

### L7. Count the failures, fix the biggest pattern, then count again

- **Struggle (strong).** 2026-11-06, agentboard `docs/plans/2026-11-06-failed-tool-calls-remediation.md`:
  "412 Claude failures" in two days of agent sessions. The first report itself over-counted: "The
  report overcounts the worst case ... By tool call id the window holds 91 \"no approval surface\"
  refusals, not 134."
- **Change (strong).** Same plan: patterns ranked by count, fixed in order, each fix checked live.
  Earlier examples of the measure-first habit: arsandbox water-sim benchmark (2026-07-02) and the
  led-console canvas (2026-05-17).
- **Proof (strong, figures).** `docs/evidence/failed-calls-2026-11-06/README.md` section A: after the
  default changed (5 Nov 01:00), bypass-mode headless sessions: 31 sessions, 865 tool calls, 0
  refusals. Before it, 91 refusals in the report window. Caveat: the windows are not the same
  length (4 Nov 00:00 to 5 Nov 01:00 before; 5 Nov 01:00 to the 6 Nov count after); the page says so. arsandbox
  `docs/INTO-THE-DEEP-HANDOFF.md`: water-sim per-frame cost "median 20.0 ms" -> "median 3.2 ms".
  led-console 236a5aa1: "Pi 4 render 10.2ms -> 8.2ms".
- **Applied in:** AgentBoard, AR Sandbox, LED Console, Touch Light (per-change memory costs, per
  `docs/top-10-projects.md`). **Demo:** 3 (AgentBoard).

## Lessons dropped

- **Give risky changes a way back (weak proof).** Mistakes are strong: defense-mcp-server 8999f30
  "Closes: PAM lockout incident 2026-03-13", 1168ed8 "hardening self-interference ... cron lockout";
  led-console 31946b43 (2026-09-19): "The 2026-09-18 hardening made one Wi-Fi failure fatal ... leaving
  no way back in." The change (backup, validate, atomic write, post-verify, auto-rollback in PAM; the
  NetSec SSH broker) is real, but the same class of lockout happened again six months later in another
  project, and there is no record that the recovery script worked. Left out until the owner can say what
  changed after September. (Also: the LED commit names a network and an address; do not quote it.)
- **Route work by model and tier.** quest-card-pipeline `docs/superpowers/plans/
  2026-09-18-model-routing-study-handoff.md` sets up a cross-vendor study, but its results
  (`REPORT.md`) live in a separate repo not in this set. Used only as a beat in the models list.
- **Prompting rules for image models.** floatingsaunarenders `docs/LESSONS.md` and
  `docs/B_SERIES_LESSONS.md` (B1 took 11 rounds, B3 6 rounds). No record of how many rounds B4 took
  after the lessons, so no proof.
- **Name and IP checks in fiction.** writing-projects March to April 2026 "IP Protection" renames.
  Real, but it involves third-party IP and a child's book; not a good fit for the page.
- **Honest data handling (BookingTrackers).** Strong as a rule, but the evidence is business data and
  partner instructions. Folded into L2 as an "applied in".

## Working with models: sources for each beat

| When | Practice | Source |
|---|---|---|
| Jul 2025 | One assistant, many attempts, output trusted | touchdesigner-mcp-server README (7f76183): "self-described \"lazy hack/vibe coder\"" |
| Nov 2025 | Role rule files per mode in Roo Code | writing-projects 1aacb7c: `.roo/rules-co-author/1_workflow.xml` etc.; `.roo` removed 2026-07-20 (4bbc714) |
| Feb–Mar 2026 | Claude Code in the repo with an AGENTS.md | touchdesigner-mcp-server f64f9af (Co-Authored-By Claude Opus 4.6); defense-mcp-server e9bd531 (2026-03-25) adds AGENTS.md |
| Apr 2026 | Lessons library loaded at every session start | floatingsaunarenders `.claude/retrospective/` |
| Jun 2026 | Many-agent audit with a refuting second pass | quest-card-pipeline audit: "93 agents, ~5.45 M tokens, 1,927 tool calls" |
| Jul 2026 | Parallel sessions, written handoffs, handoff to another vendor's model | arsandbox KB §11 ("three sessions shared these trees on 2026-07-02"); `docs/CHATGPT-5.5-HANDOFF.md` |
| Sep 2026 | A lead model with worker models and separate verifiers; mistakes catalogued per model | bookingtrackers postmortem 2026-09-21 ("94 catalog entries"); led-console `.agents/teamwork/` (explorers, challengers, auditors) |
| Oct–Nov 2026 | A board where each card is a session in its own worktree; orchestrator with caps and owner gates | agentboard; floatingsaunarenders `ORCHESTRATION.md` ("Caps: 4 open, 40 total, depth 3") |

## Privacy trims applied

No owner name, account names, emails, device or host names, IP addresses, business or competitor
names, proposed sites or money figures appear in `data.js`. Quotes containing them were trimmed or not
used (the LED SSH lockout, the netsec incidents, the floating sauna vessel and site names, the
BookingTrackers fleet table).
