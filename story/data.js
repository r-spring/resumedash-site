/* Story data for the "What changed" section. Every entry cites a repository path or commit,
   except the first arc beat, which is the owner's own account and says so.
   Research notes and evidence strength: story/evidence.md. */
window.RD_STORY = {
  arc: [
    {
      when: "2016 on",
      title: "A sandbox every summer, built by a crew",
      text: "Every summer since 2016 I have produced an AR sandbox for Bass Coast music festival. The first year I taught myself enough Linux to install the software; my creative partner, Patrick Fletcher, developed the modifications we used for many years. Later builds added a grant, a cabinet, screens in the trees and a floating second unit; the Sandbox Lounge took a crew of 12 hundreds of hours.",
      source: "Robert's own account (November 2026); not from a repository"
    },
    {
      when: "Jul 2025",
      title: "Overbuilt, and the data was wrong",
      text: "My first MCP server, for TouchDesigner. I tried a vector database, SQLite, Algolia and import pipelines. The live link to TouchDesigner worked, but the model was making up the data. Version 1.0 came from reading the HTML docs directly.",
      source: "touchdesigner-mcp-server · README.md, commit 7f76183 (2025-07-29)"
    },
    {
      when: "Aug 2025",
      title: "Shipped a search that found nothing",
      text: "The main search tool returned zero results, in released versions. The cause was a search index that was never kept in step with the data. Nothing had checked that a search returned anything.",
      source: "touchdesigner-mcp-server · commit e733ff0 (2025-08-14)"
    },
    {
      when: "Apr 2026",
      title: "Mistakes start getting written down",
      text: "An agent quoted a vessel size from memory and built a whole exhibit on it. The right number was in a file nobody opened. I added a rule to open the source first, and a lessons library that loads at the start of every session.",
      source: "floatingsaunarenders · AGENTS.md; .claude/retrospective/library/gates.yaml (2026-04-27)"
    },
    {
      when: "Jun 2026",
      title: "Green checks, broken product",
      text: "Quest Card's tracker marked all 14 plans done and the typecheck was green. A 93-agent audit, with a second agent trying to refute each finding, showed the worker crashed on boot and lint had 410 problems.",
      source: "quest-card-pipeline · docs/audit/CODEBASE_AUDIT_REPORT.md (2026-06-23)"
    },
    {
      when: "Jun 2026",
      title: "The 2025 problem, done in two days",
      text: "I came back to the TouchDesigner server. In two days it got a 92-finding audit, a 33-check validator, and live control of a running TouchDesigner. That live control stayed on a branch until it was checked against the real app, which caught three bugs first.",
      source: "touchdesigner-mcp-server · commits 9287770, faff4cf, c4d89e6 (2026-06-25 to 26)"
    },
    {
      when: "Jul 2026",
      title: "Parallel sessions collide",
      text: "Several sessions worked on the AR Sandbox at once. One deleted another's finished but uncommitted feature; others killed each other's running app. Each session now gets its own worktree, window and state files.",
      source: "arsandbox · docs/INTO-THE-DEEP-HANDOFF.md; CLAUDE.md; commit 6501ca8 (2026-07-02 to 15)"
    },
    {
      when: "Oct–Nov 2026",
      title: "A board for many agents",
      text: "Entomatical runs each task as its own session in its own worktree. Orchestrators have caps and owner gates, and failures are counted before they are fixed.",
      source: "entomatical · CLAUDE.md; docs/plans/2026-11-06-failed-tool-calls-remediation.md"
    }
  ],

  lessons: [
    {
      id: "simple",
      lesson: "Start with the plainest design that works, and cut what is not used.",
      struggle: {
        when: "Jul 2025",
        text: "For my first MCP server I kept adding machinery: a vector database, SQLite, a hosted search service, import pipelines. Each version did less.",
        quote: "Each iteration grew more complex, more sophisticated, and somehow... less functional.",
        source: "touchdesigner-mcp-server · README.md, commit 7f76183 (2025-07-29)"
      },
      change: {
        when: "Jul 2025, then written as a rule in 2026",
        text: "Version 1.0 just parsed the HTML docs. The idea slipped once (in August 2025 an unsynchronised search index broke search), so it became a written rule: shrink the tool surface, and add a dependency only when a few lines cannot do the job.",
        quote: "Smallest working design. ... Add a dependency only when a few lines cannot do the job.",
        source: "entomatical · CLAUDE.md, rule 3 (Oct 2026); first applied in touchdesigner-mcp-server b185cff (2025-07-29)"
      },
      proof: {
        text: "The June 2026 audit removed the dead search index from the published package. The defence server went from 94 tools to 31 with nothing lost: all 1,802 tests still passed.",
        figures: [
          { label: "TouchDesigner MCP npm package (MB)", before: 83, after: 22.8, source: "touchdesigner-mcp-server · commit 9287770 (2026-06-25)" },
          { label: "Defense MCP tools exposed to the model", before: 94, after: 31, source: "defense-mcp-server · commit 1aba1ba (2026-03-12)" }
        ],
        source: "touchdesigner-mcp-server 9287770; defense-mcp-server 1aba1ba"
      },
      appliedIn: ["MCP servers", "Entomatical", "LED Console"],
      demoRank: 11
    },
    {
      id: "prove",
      lesson: "A passing check is not proof; run the real thing before calling it done.",
      struggle: {
        when: "Aug 2025",
        text: "The main search tool of my TouchDesigner server returned nothing, in released versions. A week earlier a release had been titled \"comprehensive testing\".",
        quote: "search_operators tool that was returning zero results (was completely broken)",
        source: "touchdesigner-mcp-server · commit e733ff0 (2025-08-14)"
      },
      change: {
        when: "Jun 2026",
        text: "New features stay on a branch until they are checked against the real app or device. Every claim that something works must cite the command or test that showed it.",
        quote: "NOT yet verified against a live TouchDesigner ... Kept on a feature branch; no version bump until verified.",
        source: "touchdesigner-mcp-server · commit faff4cf (2026-06-26)"
      },
      proof: {
        text: "The live check the same day caught a bug of the same kind as 2025, an empty result, before release. In Entomatical's October parity run, live runs found real bugs that the existing tests had missed.",
        quote: "\"checked with `npm test`\" alone would have marked four of these features done with the bugs in them.",
        quoteSource: "entomatical · docs/evidence/parity-win-2026-10-31/LESSONS.md, row 12",
        figures: [],
        source: "touchdesigner-mcp-server c4d89e6 (2026-06-26): \"td_list_network ... always reported an empty network\""
      },
      appliedIn: ["MCP servers", "Entomatical", "BookingTrackers", "Homelab NetSec"],
      demoRank: 4
    },
    {
      id: "canon",
      lesson: "Keep one written source of truth, and never quote a number from memory.",
      struggle: {
        when: "Apr 2026",
        text: "An agent used a vessel size from memory. A composite, a verification pass and a GPS exhibit were built on it before I caught it. In September the same thing happened with LED counts in another project.",
        quote: "The canonical doc says so on line 11–12 and warns \"Do not conflate the two figures\" — but the warning was never read.",
        source: "floatingsaunarenders · AGENTS.md, \"Canonical dimensions\" (2026-04-22 session)"
      },
      change: {
        when: "Apr–Sep 2026",
        text: "First: open the source before quoting and tag every number CANON, DERIVED, MEMORY or GUESS. Then, for values that change on the hardware: delete the copies and let the device be the only record.",
        quote: "a second number in the repo drifts no matter what the comment above it says, and this one already had, three times in one evening.",
        source: "led-console · commit 6ea7a8c6 (2026-09-21)"
      },
      proof: {
        text: "The LED count now lives in one place. The commit shows why that matters: a stale copy would have let a 565-pixel strip draw more current than its supply could give. The fallback now always errs dim.",
        quote: "the old 397 would have allowed 10.6 A on 565 pixels ... against an 8 A supply.",
        quoteSource: "led-console · commit ff57fae7 (2026-09-20)",
        figures: [
          { label: "Places the LED count was written", before: 6, after: 1, source: "led-console · commits ff57fae7, 6ea7a8c6 (\"at least six places\")" }
        ],
        source: "led-console ff57fae7, 6ea7a8c6"
      },
      appliedIn: ["Floating Sauna", "LED Console", "AR Sandbox"],
      demoRank: 6
    },
    {
      id: "isolate",
      lesson: "Give every parallel agent its own worktree and its own running copy.",
      struggle: {
        when: "Jul 2026",
        text: "Three sessions shared one AR Sandbox tree. One deleted another's finished but uncommitted feature. Later, sessions kept killing each other's running app by process name.",
        quote: "I mis-read those changes as an unrequested subagent injection and stripped them",
        source: "arsandbox · docs/INTO-THE-DEEP-HANDOFF.md (2026-07-02)"
      },
      change: {
        when: "Jul–Oct 2026",
        text: "Each session got named windows and its own state files, and killing by name was banned. From October every Entomatical task runs in its own git worktree and branch.",
        quote: "NEVER kill by bare process name",
        source: "arsandbox · CLAUDE.md; commits 6501ca8, c1c261c (2026-07-15)"
      },
      proof: {
        text: "Nine workers ran in parallel in Entomatical's 31 October parity run. The only clash over shared state was a machine-wide ledger outside any worktree, and the lesson recorded was to test it on a scratch copy. This shows isolation holding; it is not a measured drop in collisions.",
        quote: "The real ledger could not be owned for the handover test because five other workers' windows kept claiming it",
        quoteSource: "entomatical · docs/evidence/parity-win-2026-10-31/LESSONS.md, row 9",
        figures: [],
        source: "entomatical · docs/evidence/parity-win-2026-10-31/LESSONS.md"
      },
      appliedIn: ["Entomatical", "AR Sandbox", "Floating Sauna", "BookingTrackers"],
      demoRank: 1
    },
    {
      id: "memory",
      lesson: "Write lessons and handoffs down so the next session starts where the last one stopped.",
      struggle: {
        when: "Jul 2026",
        text: "The deleted feature above had a handoff note explaining it. The session that deleted it never read the note.",
        quote: "Root cause: I did not read the parallel-session handoff memory before editing shared files.",
        source: "arsandbox · docs/INTO-THE-DEEP-HANDOFF.md (2026-07-02)"
      },
      change: {
        when: "Apr 2026 onward",
        text: "Projects keep a lessons library of rules and checks, injected at session start. Handoffs are written so another model can start cold; one AR Sandbox handoff was written for a different vendor's model.",
        quote: "everything a fresh AI developer (or human) needs to pick up development of this project cold",
        source: "arsandbox · docs/CHATGPT-5.5-HANDOFF.md (2026-07-07)"
      },
      proof: {
        text: "The deleted feature was restored from the handoff record the same day. Rules that turn up again in a second project move to a shared library. It is not a cure: an October log still lists standing rules that a session failed to apply.",
        quote: "Standing rules not re-applied",
        quoteSource: "floatingsaunarenders · .claude/retrospective/library/SESSIONS_LOG.md (2026-10-05)",
        figures: [],
        source: "arsandbox commit 8c93e1f (2026-07-02); floatingsaunarenders SESSIONS_LOG.md (2026-09-27)"
      },
      appliedIn: ["Floating Sauna", "BookingTrackers", "Marrowmere", "AR Sandbox", "Entomatical"],
      demoRank: null
    },
    {
      id: "refute",
      lesson: "Have a second agent try to refute the work, not the agent that did it.",
      struggle: {
        when: "Jun 2026",
        text: "Quest Card's plans were written and executed in a week, and the tracker marked them done. Typecheck was green and about 1,015 tests passed, while the worker crashed on boot.",
        quote: "The project is not production-ready, and — more dangerously — its own signals say it is.",
        source: "quest-card-pipeline · docs/audit/CODEBASE_AUDIT_REPORT.md (2026-06-23)"
      },
      change: {
        when: "Jun 2026 onward",
        text: "Findings and finished work go to a separate agent whose job is to disprove them. Verifiers report; they do not repair what they check.",
        quote: "Every major/critical finding was re-checked by a second agent instructed to refute it.",
        source: "quest-card-pipeline · docs/audit/CODEBASE_AUDIT_REPORT.md (2026-06-23)"
      },
      proof: {
        text: "Of the audit's major and critical findings, 43 held, 31 changed severity and 2 were thrown out. In BookingTrackers a verifier rejected a worker's hand-written \"diff\" with made-up hashes. On the LED Console an adversarial review pass cut per-frame work sharply.",
        quote: "Root rejected it and obtained a real diff.",
        quoteSource: "bookingtrackers · archive/2026-10-13/docs/postmortems/2026-09-21_completion_orchestration_midrun_human.md, M02",
        figures: [
          { label: "Surfaces built per frame, LED Console panel 1", before: 118, after: 2, source: "led-console · commit 67c63793 (2026-08-25)" },
          { label: "Panel 1 render time (µs)", before: 3204, after: 1303, source: "led-console · commit 67c63793 (2026-08-25)" }
        ],
        source: "quest-card-pipeline audit; led-console 67c63793"
      },
      appliedIn: ["Quest Card", "BookingTrackers", "LED Console", "AR Sandbox"],
      demoRank: null
    },
    {
      id: "measure",
      lesson: "Count the failures, fix the biggest pattern, then count again.",
      struggle: {
        when: "Nov 2026",
        text: "412 agent tool calls failed between 4 and 6 November during Entomatical work. Even the first count was wrong: one batch was counted twice.",
        quote: "The report overcounts the worst case. ... By tool call id the window holds 91 \"no approval surface\" refusals, not 134.",
        source: "entomatical · docs/plans/2026-11-06-failed-tool-calls-remediation.md"
      },
      change: {
        when: "Nov 2026",
        text: "Failures were grouped by pattern, ranked by count and fixed in order, each fix checked live. The same habit drove earlier speed work: benchmark, change, benchmark again.",
        quote: "Since 5 Nov 01:00 no headless card was refused",
        source: "entomatical · docs/plans/2026-11-06-failed-tool-calls-remediation.md"
      },
      proof: {
        text: "After the default changed, 31 headless sessions made 865 tool calls with no refusals. The before and after windows are not the same length. Earlier, the AR Sandbox water simulation and the LED canvas were measured before and after each change.",
        figures: [
          { label: "Headless-session refusals (before: 4 Nov 00:00 to 5 Nov 01:00; after: 31 sessions, 865 calls)", before: 91, after: 0, source: "entomatical · docs/evidence/failed-calls-2026-11-06/README.md, section A" },
          { label: "AR Sandbox water sim, median ms per frame", before: 20.0, after: 3.2, source: "arsandbox · docs/INTO-THE-DEEP-HANDOFF.md; commit ca0b8cb (2026-07-02)" },
          { label: "LED Console canvas render on a Pi 4 (ms)", before: 10.2, after: 8.2, source: "led-console · commit 236a5aa1 (2026-05-17)" }
        ],
        source: "entomatical docs/evidence/failed-calls-2026-11-06/README.md"
      },
      appliedIn: ["Entomatical", "AR Sandbox", "LED Console"],
      demoRank: 1
    }
  ],

  models: [
    {
      when: "Jul 2025",
      practice: "One assistant, many attempts",
      text: "I kept trying bigger designs, spending tokens on each, while the model made up the data it worked from.",
      source: "touchdesigner-mcp-server · README.md (2025-07-29): \"self-described 'lazy hack/vibe coder'\""
    },
    {
      when: "Nov 2025",
      practice: "Role rules per mode",
      text: "In Roo Code I wrote custom modes with their own rule files, such as a co-author and a cover designer for the writing projects.",
      source: "writing-projects · commit 1aacb7c, .roo/rules-co-author/ (2025-11-12)"
    },
    {
      when: "Feb–Mar 2026",
      practice: "An agent in the repo, with project rules",
      text: "Claude Code started committing alongside me, and repos gained an AGENTS.md that every session reads first.",
      source: "touchdesigner-mcp-server f64f9af (2026-02-21); defense-mcp-server e9bd531 (2026-03-25)"
    },
    {
      when: "Apr 2026",
      practice: "A lessons library at every session start",
      text: "After each long session the mistakes are distilled into rules and small check functions, and a hook loads the digest when the next session starts.",
      source: "floatingsaunarenders · .claude/retrospective/README.md; library/gates.yaml"
    },
    {
      when: "Jun 2026",
      practice: "Many agents audit; a second agent refutes",
      text: "The Quest Card audit used 93 agents. Each serious finding went to a second agent told to disprove it.",
      source: "quest-card-pipeline · docs/audit/CODEBASE_AUDIT_REPORT.md (2026-06-23)"
    },
    {
      when: "Jul 2026",
      practice: "Parallel sessions with written handoffs",
      text: "Several sessions worked at once and passed work through handoff files, including one handoff written for another vendor's model. Collisions led to one worktree and one running copy per session.",
      source: "arsandbox · AR-Sandbox-KnowledgeBase.md §11; docs/CHATGPT-5.5-HANDOFF.md (2026-07-07)"
    },
    {
      when: "Sep 2026",
      practice: "A lead model, worker models, separate verifiers",
      text: "A lead session split work across several worker models. Verifiers checked returns, and every mistake was catalogued against the model that made it.",
      source: "bookingtrackers · archive/2026-10-13/docs/postmortems/2026-09-21_completion_orchestration_midrun_human.md; led-console .agents/teamwork/"
    },
    {
      when: "Oct–Nov 2026",
      practice: "A board of isolated sessions, with caps and gates",
      text: "Each Entomatical card is a Claude, Codex, Grok or Antigravity session in its own worktree. Orchestration plans set limits on open cards and depth, and merges, pushes and deploys wait for my word.",
      source: "entomatical · CLAUDE.md; floatingsaunarenders · ORCHESTRATION.md (2026-11-09)"
    }
  ]
};
