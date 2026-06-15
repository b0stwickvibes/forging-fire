---
name: deep-swarm
description: Run a STANDARDIZED rigorous multi-agent swarm on any ambitious build, audit, migration, or skill-forge. Use when the user wants the "full rigor" / "in-depth swarm" / "do this properly with research + premortem + review loops", or says "deep-swarm this", "run a deep swarm", "swarm it", "forge skills", "research → premortem → build → triple-loop". Use for work too big or too important for a single pass — multi-target feature builds, cross-cutting audits, large migrations, or generating new skills. The rigor (research → expert/design-agent gauntlet → premortem → spec → build → triple-loop verify → capture) is ONE invariant engine; per-repo personality is config. Not for trivial single-file edits or quick lookups — that's overkill.
version: 1.0.0
---

# deep-swarm — the reusable rigorous-swarm engine

One **standardized spine**; per-project personality is **DATA, never a fork**. Generic engine + archetype + instance config. Forking the orchestration per project = drift + the rigor can't improve once-for-all. Config-driven keeps the engine DRY: fix/upgrade the spine once → every project benefits, while each repo still behaves to its own conventions.

## The invariant spine (never edited per project)
```
research → expert/design-agent gauntlet → premortem → spec
   → [USER GATE: review specs before any build]
   → build → triple-loop (A spec-eval · B expert-adversarial · C live-scenario) → revise → verify → capture
```
Engine: `~/.claude/workflows/deep-swarm.js` (the Workflow). Interface + brains: this file.

## The 3 layers
1. **Spine (global, write once):** this skill + `deep-swarm.js`. The rigor above. Invariant.
2. **Project profile (baked once per repo):** `.claude/deep-swarm.profile.json` — the personalization the spine reads. Carries: `archetype`, `expert_agents` (the gauntlet roster, EXACT registry agent names), `conventions` (pulled from the repo CLAUDE.md — tokens/forbidden-patterns/stack), `build_instruction` (how to build ONE target for this archetype), `success_axis` (what "world-class" means here), `route_targets`, `depth`.
3. **Run args (per invocation):** the immediate task + targets, passed live.

## The two commands

### `/deep-swarm init` — bake the profile (once per repo)
1. Read the repo `CLAUDE.md` (+ stack from package.json/pyproject). Extract conventions: design tokens, forbidden patterns, test/lint gates, the stack, the success bar.
2. Pick the `archetype` (new-skill / feature / audit / migration / design-system / content) and the matching `expert_agents` gauntlet from YOUR agent registry (use EXACT names as they appear in your Agent tool registry — e.g. `Motion Engineer`, `UI Designer`, `UX Architect`, `Code Reviewer`, `Software Architect`, `Backend Architect`, etc. The live registry uses display names, not slugs).
3. Short grill only for what can't be derived: depth/budget, the success_axis wording, route_targets (which orchestrators to wire results into).
4. Write `.claude/deep-swarm.profile.json` (schema in `reference/profile.template.json`).

### `/deep-swarm <task>` — run the swarm (personalized)
1. Load `.claude/deep-swarm.profile.json`. If missing → run init first.
2. **Decompose** the task into `targets: [{id, name, focus}]` (the fan-out units). Confirm the list with the user if non-obvious.
3. **Plan run:** `Workflow({ scriptPath: '~/.claude/workflows/deep-swarm.js', args: { mode:'plan', task, targets, profile } })` (expand `~` to your absolute home path when invoking). Save the returned `specs` to `.claude/.deep-swarm/<run>-specs.json`.
4. **USER GATE:** present the specs + premortems in a tight table. This is the "premortem before creation" checkpoint. User approves / adjusts.
5. **Build run:** `Workflow({ scriptPath: '~/.claude/workflows/deep-swarm.js', args: { mode:'build', task, specs, profile } })`. The engine builds each target then runs the triple-loop (A/B/C) → revise → verify.
6. Present the verdicts + postmortems. For any `verify.pass === false`, do a targeted second build pass on that target only.
7. **Capture** the run to your memory/knowledge store (one dense note: what was built, the premortem lessons, the verdicts) + update the profile if the run surfaced a better gauntlet/convention.

## Resume / iterate (engine reality)
- The Workflow returns a `runId`. If a stage fails (e.g. an invalid `expert_agents` name — must be an exact registry agent), edit `deep-swarm.profile.json` or the script and re-invoke with `{scriptPath, resumeFromRunId}` — completed agents return cached, only fixed/new ones re-run.
- `expert_agents` MUST be exact registry agent names or that gauntlet branch silently drops.

## Presets
**skill-forge** = a deep-swarm preset: `archetype: "new-skill"`, gauntlet = the design agents, `build_instruction` = "write a SKILL.md (+ reference/) following skill-creator conventions, with a trigger-encoding description so it auto-fires," `success_axis` = "a developer with only this skill produces world-class output." See `reference/skill-forge.preset.json`. Invoke: `/deep-swarm forge skills <list>` (or any "forge a skill / make this a reusable skill" ask).

Other natural presets (archetype → gauntlet): **feature** → Software Architect + Frontend/Backend + Code Reviewer · **audit** → Code Reviewer + Software Architect + (a DB/infra specialist) · **migration** → Software Architect + the relevant specialists · **design-system** → UI Designer + UX Architect + Motion Engineer.

## When to use / not
- **Use:** multi-target builds, cross-cutting audits, big migrations, new skills, anything where one ad-hoc pass would underdeliver and the cost of doing it twice is worse than doing it right (research-rigor up front, not after).
- **Don't:** trivial single-file edits, quick lookups, or work with no real fan-out. The swarm is heavy by design; match it to ambition.

## Why this is the right shape
DRY rigor (one engine, improved once-for-all) + bespoke-without-divergence (profile per repo) + presets (skill-forge is data, not a separate system). Crystallize a preset only AFTER a first live run proves it end-to-end — the premortem applied to the pipeline itself.

## Dependencies
- The engine `deep-swarm.js` must live at `~/.claude/workflows/deep-swarm.js`.
- The agent names in your profile's `expert_agents` must exist in YOUR Agent tool registry (exact display names) — otherwise that gauntlet branch silently drops. If you don't have agents by those names, either add them or swap in names you do have.
