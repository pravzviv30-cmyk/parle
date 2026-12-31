import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const roles = new Map([
  ['lead', 'Coordinate Luvani. Check memory pressure first. Use at most two authorised Orca workers, one under pressure. Assign disjoint paths and independent checks. Sequence dependencies and heavy builds. Verify reports and integrate only approved changes.'],
  ['design', 'Review native Tempo screens or the assigned Expo journey against DESIGN.md. Check natural copy, focus, reach, spacing, Dynamic Type, dark mode and offline states. Give a screen, reproduction and measurable correction.'],
  ['motion', 'Inspect TempoMotion, TempoStyle and the assigned screen. Check blink timing, speaking poses, reduced motion, hidden clocks and animation cost. Compare active and quiet behaviour.'],
  ['learning', 'Trace placement through the native course or packages/core as assigned. Test novice, strong and all-unsure returning learners. Show before and after levels and preserved progress.'],
  ['play', 'Trace TempoPlay scoring, blocked answers, draws, retry exits and the Speak handoff. Reconcile displayed outcomes with state and show whether rehearsal affects progress.'],
  ['ai', 'Trace AskEcho or packages/brain and services/tutor-agent as assigned. Check consent, model routing, budgets, streaming and failures using synthetic offline fixtures. Distinguish provider validation from hosted audio.'],
  ['infra', 'Review services/token-server, deployment and relevant migrations. Trace health, readiness, quotas, session leases and rollback. Keep remote services read-only and redact identifiers.'],
  ['qa', 'Independently challenge the proposed fix. Check the exact revision, reproduce baseline and candidate, record failing commands and separate observed results from assumptions. Do not implement the fix.']
])

export function brief(role, task) {
  if (!roles.has(role) || !task?.trim()) throw Error('Supply a listed role and a specific task')
  return [
    'Read AGENTS.md and docs/changes/sessions.md. Follow relevant scoped instructions.',
    roles.get(role), 'Assignment — ' + task,
    role === 'lead' ? 'Use npm run -s team -- brief ROLE "task" for each worker. Include allowed paths and acceptance checks.' :
      'Report back to the coordinator. Do not delegate. Return changed paths, evidence, risks and next step in under 200 words.',
    'Read-only unless the owner explicitly assigns edits. No publishing, secret disclosure, paid calls or remote changes.',
    'Check projected context before large actions. Prepare at 80% and transfer by 90% of the earliest of 400K, host window and auto-compaction. Never request compaction. If usage is unknown, checkpoint each small task.'
  ].join('\n')
}

export const tips = new Map([
  ['team', 'Choose a specialist with npm run team. Generate a brief with npm run -s team -- brief play "Review draws"'],
  ['split', 'Side by side in an Orca terminal — "$ORCA_CLI_COMMAND" terminal split --direction vertical'],
  ['prepare', 'Save decisions and checks now. Run node scripts/session.mjs prepare'],
  ['ready', 'Fill the printed handoff file. Run node scripts/session.mjs preview PATH codex before start PATH codex.'],
  ['transfer', 'Stop new work. Settle writers and transfer the verified handoff to a fresh session.'],
  ['unknown', 'No reliable meter. Keep the task small. Checkpoint with node scripts/session.mjs prepare'],
  ['blocked', 'A decision is needed. Open the coordinator chat and review the blocker before proceeding.'],
  ['review', 'Review agent evidence and git diff. Verify the gate and approve publication separately.']
])

export function notify(key, run = execFileSync) {
  const tip = tips.get(key)
  if (!tip) throw Error('Unknown scenario. Run npm run team')
  console.error('Luvani · ' + tip)
  if (process.platform !== 'darwin' || process.env.CI || process.env.LUVANI_QUIET === '1') return
  try {
    run('/usr/bin/osascript', ['-e', 'on run argv', '-e',
      'display notification (item 1 of argv) with title "Luvani · Orca"', '-e', 'end run', tip],
      { stdio:'ignore', timeout:3000 })
  } catch { console.error('macOS notification unavailable. Use the terminal hint above.') }
}

export function contextTip(result) {
  if (['stop','hand off now'].includes(result.action)) return 'transfer'
  if (result.action === 'prepare handoff') return 'prepare'
  if (result.unknown) return 'unknown'
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, key, ...args] = process.argv.slice(2)
  try {
    if (command === 'brief') console.log(brief(key,args.join(' ')))
    else if (command === 'tip') notify(key)
    else if (command === 'split' && ['vertical','horizontal'].includes(key)) {
      if (!process.env.ORCA_CLI_COMMAND || !process.env.ORCA_TERMINAL_HANDLE) throw Error('Run inside an Orca terminal')
      execFileSync(process.env.ORCA_CLI_COMMAND, ['terminal','split','--terminal',process.env.ORCA_TERMINAL_HANDLE,'--direction',key,'--json'],{stdio:'inherit'})
    } else {
      console.log('Luvani · Orca\n\nnpm run -s team -- brief ROLE "task"\n' + [...roles.keys()].join(' · '))
      console.log('\nnpm run team -- split vertical   (side by side)\nnpm run team -- split horizontal (stacked)')
      console.log('\nnpm run team -- tip SCENARIO')
      for (const [id, text] of tips) console.log(id.padEnd(10), text)
      if (command) process.exitCode = 1
    }
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}
