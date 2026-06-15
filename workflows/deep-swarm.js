// deep-swarm.js — the standardized rigorous-swarm ENGINE (Layer 1, write once).
// Invariant spine: research -> expert/design-agent gauntlet -> premortem -> spec
//                  [gate] -> build -> triple-loop (A spec-eval / B expert-adversarial /
//                  C live-scenario) -> revise -> verify -> (caller captures).
// Personalization is DATA, never a fork: everything bespoke comes from `args.profile`
// (baked per repo in .claude/deep-swarm.profile.json) + the live `args`.
// Invoke via the deep-swarm SKILL: Workflow({scriptPath:'.../deep-swarm.js', args:{...}}).
//
// args = {
//   mode: 'plan' | 'build',
//   task: string,                       // the human ask ("forge 4 animation skills", "audit X")
//   targets: [{ id, name, focus }],     // plan mode: what to fan out over
//   specs:   [ <locked spec objects> ], // build mode: the approved plan output
//   profile: {
//     archetype,                        // 'new-skill' | 'feature' | 'audit' | 'migration' | ...
//     expert_agents: [ 'Motion Engineer', 'UI Designer', ... ],  // REGISTRY names (exact)
//     conventions,                      // string pulled from repo CLAUDE.md (tokens/forbidden/stack)
//     build_instruction,                // how to BUILD one target (archetype-specific)
//     success_axis,                     // what "world-class / nails it" means here
//     depth,                            // 'standard' | 'deep'
//   },
// }

export const meta = {
  name: 'deep-swarm',
  description: 'Standardized rigorous multi-agent swarm: research -> gauntlet -> premortem -> spec -> build -> triple-loop -> verify. Profile-driven; skill-forge is one preset.',
  phases: [
    { title: 'Research', detail: 'deep git/OSS/codebase research per target' },
    { title: 'Gauntlet', detail: 'profile expert agents critique each draft' },
    { title: 'Premortem', detail: 'failure modes + mitigations per target' },
    { title: 'Spec', detail: 'synthesize the locked spec (plan mode stops here)' },
    { title: 'Build', detail: 'execute each target from its spec' },
    { title: 'Loop A+B', detail: 'spec-conformance + expert adversarial review' },
    { title: 'Loop C', detail: 'live-scenario: exercise the build against its success axis' },
    { title: 'Revise', detail: 'fold all gaps -> final' },
    { title: 'Verify', detail: 're-judge + postmortem' },
  ],
}

// Defensive: normalize `args` whether the runtime delivers it as an object or a
// JSON string (some transport paths stringify it). Fix-the-spine-once.
const ARGS = typeof args === 'undefined'
  ? {}
  : (typeof args === 'string'
      ? (() => { try { return JSON.parse(args) } catch { return {} } })()
      : (args || {}))
log(`deep-swarm args: type=${typeof args} mode=${ARGS.mode || 'none'} targets=${(ARGS.targets || []).length} experts=${((ARGS.profile || {}).expert_agents || []).length}`)

const P = (ARGS && ARGS.profile) || {}
const EXPERTS = Array.isArray(P.expert_agents) && P.expert_agents.length ? P.expert_agents : ['Code Reviewer', 'Software Architect']
const CONV = P.conventions || '(no project conventions provided)'
const BUILD_INSTRUCTION = P.build_instruction || 'Build the target to its spec, matching the project conventions.'
const SUCCESS_AXIS = P.success_axis || 'production-grade, world-class output a senior engineer would approve'
const ARCH = P.archetype || 'generic'
const TASK = (ARGS && ARGS.task) || 'deep swarm'

const S_RESEARCH = { type: 'object', additionalProperties: false, properties: {
  landscape: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { name: { type: 'string' }, what: { type: 'string' }, signal: { type: 'string' } }, required: ['name', 'what', 'signal'] } },
  core_patterns: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { name: { type: 'string' }, detail: { type: 'string' } }, required: ['name', 'detail'] } },
  laws: { type: 'array', items: { type: 'string' } },
  pitfalls: { type: 'array', items: { type: 'string' } },
  when_to_use: { type: 'array', items: { type: 'string' } },
  ceiling: { type: 'string' },
  sources: { type: 'array', items: { type: 'string' } },
}, required: ['landscape', 'core_patterns', 'laws', 'pitfalls', 'when_to_use', 'ceiling', 'sources'] }

const S_PREMORTEM = { type: 'object', additionalProperties: false, properties: {
  failure_modes: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { mode: { type: 'string' }, cause: { type: 'string' }, signal: { type: 'string' }, mitigation: { type: 'string' } }, required: ['mode', 'cause', 'signal', 'mitigation'] } },
  top_risk: { type: 'string' },
}, required: ['failure_modes', 'top_risk'] }

const S_SPEC = { type: 'object', additionalProperties: false, properties: {
  target_id: { type: 'string' },
  name: { type: 'string' },
  one_line: { type: 'string' },
  trigger_criteria: { type: 'array', items: { type: 'string' } },
  delivers: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { item: { type: 'string' }, why: { type: 'string' } }, required: ['item', 'why'] } },
  laws: { type: 'array', items: { type: 'string' } },
  anti_patterns: { type: 'array', items: { type: 'string' } },
  premortem_mitigations: { type: 'array', items: { type: 'string' } },
  references: { type: 'array', items: { type: 'string' } },
  success_test: { type: 'string' },
}, required: ['target_id', 'name', 'one_line', 'trigger_criteria', 'delivers', 'laws', 'anti_patterns', 'premortem_mitigations', 'references', 'success_test'] }

const S_REVIEW = { type: 'object', additionalProperties: false, properties: {
  conforms: { type: 'boolean' },
  gaps: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { item: { type: 'string' }, issue: { type: 'string' }, fix: { type: 'string' } }, required: ['item', 'issue', 'fix'] } },
}, required: ['conforms', 'gaps'] }

const S_LOOPC = { type: 'object', additionalProperties: false, properties: {
  verdict: { type: 'string', enum: ['nails', 'minor_gaps', 'major_gaps'] },
  evidence: { type: 'string' },
  gaps: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { gap: { type: 'string' }, fix: { type: 'string' } }, required: ['gap', 'fix'] } },
}, required: ['verdict', 'evidence', 'gaps'] }

const S_VERIFY = { type: 'object', additionalProperties: false, properties: {
  pass: { type: 'boolean' },
  residual: { type: 'array', items: { type: 'string' } },
  postmortem_top_risk: { type: 'string' },
  revisit_when: { type: 'string' },
}, required: ['pass', 'residual', 'postmortem_top_risk', 'revisit_when'] }

// ─────────────────────────────────────────────────────────────────────────────
// PLAN mode: research -> gauntlet -> premortem -> spec (per target). Returns specs.
// ─────────────────────────────────────────────────────────────────────────────
if ((ARGS && ARGS.mode) === 'plan') {
  const targets = (ARGS && ARGS.targets) || []
  const specs = await pipeline(
    targets,
    (t) => agent(
      `Deep, CURRENT research for "${t.name}" — part of: ${TASK} (archetype: ${ARCH}). Scope: ${t.focus}\n\n` +
      `Research across git + open source + (if relevant) the local codebase: the real landscape (best libs/repos/approaches with adoption + health), the battle-tested patterns to teach/use, the hard laws, the failure pitfalls, when-to-use, and the practical ceiling. Cite sources. Current best practice over dated material.\n\nProject conventions to honor: ${CONV.slice(0, 1500)}`,
      { label: `research:${t.id}`, phase: 'Research', schema: S_RESEARCH },
    ),
    (research, t) => parallel(
      EXPERTS.map((ex) => () => agent(
        `Adversarial expert review (${ex}) of the plan for "${t.name}" (part of: ${TASK}). Research:\n${JSON.stringify(research).slice(0, 5000)}\n\nWhat MUST this deliver to be ${SUCCESS_AXIS}? What would make it mediocre? Which patterns/laws/anti-patterns are non-negotiable? Be specific, opinionated, ruthless.`,
        { label: `gauntlet:${String(ex).split(' ')[0]}:${t.id}`, phase: 'Gauntlet', agentType: ex },
      )),
    ).then((critiques) => ({ t, research, critiques: critiques.filter(Boolean) })),
    (b, t) => agent(
      `Premortem for "${t.name}" (part of: ${TASK}). Imagine 6 months out it shipped mediocre/generic and got abandoned — work backward. Use research + expert critiques:\n${JSON.stringify({ research: b.research, critiques: b.critiques }).slice(0, 6000)}\n\nTop failure modes (cause/signal/mitigation each) + the single top risk.`,
      { label: `premortem:${t.id}`, phase: 'Premortem', schema: S_PREMORTEM },
    ).then((premortem) => ({ ...b, premortem })),
    (b, t) => agent(
      `Synthesize the LOCKED SPEC for "${t.name}" (target_id "${t.id}") from research + ${EXPERTS.length} expert critiques + premortem. Fuse into a concrete spec that drives the build.\nRESEARCH: ${JSON.stringify(b.research).slice(0, 4000)}\nCRITIQUES: ${JSON.stringify(b.critiques).slice(0, 4000)}\nPREMORTEM: ${JSON.stringify(b.premortem).slice(0, 2500)}\n\nDefine: trigger_criteria (when this fires), what it delivers, the hard laws, anti-patterns, baked premortem mitigations, references, and a concrete success_test (the scenario the build must nail = ${SUCCESS_AXIS}).\n\nRespond ONLY by calling StructuredOutput with the spec object — no prose.`,
      { label: `spec:${t.id}`, phase: 'Spec', schema: S_SPEC },
    ),
  )
  return { mode: 'plan', archetype: ARCH, specs: specs.filter(Boolean) }
}

// ─────────────────────────────────────────────────────────────────────────────
// BUILD mode: build -> triple-loop (A+B / C) -> revise -> verify (per spec).
// ─────────────────────────────────────────────────────────────────────────────
const specs = (ARGS && ARGS.specs) || []
const built = await pipeline(
  specs,
  (spec) => agent(
    `BUILD this target to its locked spec (archetype: ${ARCH}, part of: ${TASK}).\n\nSPEC:\n${JSON.stringify(spec).slice(0, 7000)}\n\nBUILD INSTRUCTION: ${BUILD_INSTRUCTION}\n\nProject conventions (honor exactly): ${CONV.slice(0, 2500)}\n\nDeliver everything in the spec — every trigger, deliverable, law, anti-pattern, and premortem mitigation, made concrete and usable. Then report what you produced (paths + a 2-line summary).`,
    { label: `build:${spec.target_id}`, phase: 'Build' },
  ).then((build) => ({ spec, build })),
  (b, spec) => parallel([
    () => agent(
      `LOOP A — spec conformance. Review what was just built against this spec:\n${JSON.stringify(spec).slice(0, 5000)}\nDoes the build contain EVERY trigger, deliverable, law, anti-pattern, and premortem mitigation — concretely and usably? List real gaps (missing/vague/non-actionable).`,
      { label: `loopA:${spec.target_id}`, phase: 'Loop A+B', schema: S_REVIEW },
    ),
    ...EXPERTS.map((ex) => () => agent(
      `LOOP B — adversarial expert review (${ex}). If someone used ONLY this build, would the result be ${SUCCESS_AXIS} or drift to generic/broken? What's missing, weak, or wrong? Be specific, list gaps with fixes. Build summary: ${JSON.stringify(b.build).slice(0, 2500)}`,
      { label: `loopB:${String(ex).split(' ')[0]}:${spec.target_id}`, phase: 'Loop A+B', agentType: ex, schema: S_REVIEW },
    )),
  ]).then((reviews) => ({ ...b, reviews: reviews.filter(Boolean) })),
  (b, spec) => agent(
    `LOOP C — live-scenario. Exercise the build against its success_test: "${spec.success_test}". Acting as a user with ONLY this build, walk the scenario and produce the real output/approach it leads to. Then judge ruthlessly: did it hit ${SUCCESS_AXIS}, or did gaps force improvisation/generic results? Cite specifics. Verdict + gaps.`,
    { label: `loopC:${spec.target_id}`, phase: 'Loop C', schema: S_LOOPC },
  ).then((loopC) => ({ ...b, loopC })),
  (b, spec) => agent(
    `REVISE to close every real gap from the 3 loops.\nLOOP A+B gaps: ${JSON.stringify(b.reviews.map((r) => r && r.gaps).flat().filter(Boolean)).slice(0, 6000)}\nLOOP C (verdict ${b.loopC.verdict}) gaps: ${JSON.stringify(b.loopC.gaps).slice(0, 3000)}\n\nFix every real gap in the build (re-open and edit what you produced). Keep what's strong. Report a tight changelog. Honor conventions: ${CONV.slice(0, 1500)}`,
    { label: `revise:${spec.target_id}`, phase: 'Revise' },
  ).then((revise) => ({ ...b, revise })),
  (b, spec) => agent(
    `VERIFY + POSTMORTEM. Re-judge the REVISED build against success_test "${spec.success_test}": following only this build, does the scenario now produce ${SUCCESS_AXIS}? pass=true only if yes. List residual weaknesses. Short postmortem: top residual risk + when to revisit.`,
    { label: `verify:${spec.target_id}`, phase: 'Verify', schema: S_VERIFY },
  ).then((verify) => ({ target_id: spec.target_id, name: spec.name, loopC_initial: b.loopC.verdict, verify })),
)
return { mode: 'build', archetype: ARCH, built: built.filter(Boolean) }
