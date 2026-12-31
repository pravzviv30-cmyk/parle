import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contextTip, notify } from './team.mjs'

function tokens(value) {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw Error('Expected a whole token count')
  return Number(value)
}

export function budget(used, window, compact, upcoming = '0') {
  const unknown = [used, window, compact].includes('unknown')
  const limit = Math.min(400000, window === 'unknown' ? Infinity : tokens(window),
    ['off','unknown'].includes(compact) ? Infinity : tokens(compact))
  if (!limit) throw Error('Expected a positive context limit')
  const projected = (used === 'unknown' ? 0 : tokens(used)) + tokens(upcoming)
  const prepare = Math.floor(limit * 0.8)
  const handoff = Math.floor(limit * 0.9)
  const action = projected >= limit ? 'stop' : projected >= handoff ? 'hand off now' :
    projected >= prepare ? 'prepare handoff' : unknown ? 'checkpoint each small task and hand off before expanding scope' : 'continue'
  return { limit, prepare, handoff, projected: used === 'unknown' ? null : projected, unknown, action }
}

const fields = ['Goal and allowed files', 'Decisions and constraints', 'Changes and ownership',
  'Checks and evidence', 'Open risks and pending approvals', 'Workers and running commands', 'Next verified step']
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const prefix = 'output/handoffs/session-'

export function main([command, ...args]) {
  if (command === 'check' && [3,4].includes(args.length)) return budget(...args)
  if (git('rev-parse','--show-toplevel') !== process.cwd()) throw Error('Run from the checkout root')
  const state = ['Checkout ' + process.cwd(), 'Branch ' + git('branch','--show-current'),
    'HEAD ' + git('rev-parse','HEAD')].join('\n')
  if (command === 'prepare' && !args.length) {
    mkdirSync('output/handoffs', { recursive:true, mode:0o700 })
    const path = mkdtempSync(prefix) + '/handoff.md'
    writeFileSync(path, '# Luvani handoff\n\n' + state + '\n\n' +
      fields.map(field => '## ' + field + '\nTODO').join('\n\n') + '\n', {mode:0o600})
    return path
  }
  const [path, agent] = args
  if (['preview','start'].includes(command) && args.length === 2 &&
      /^output\/handoffs\/session-[a-zA-Z0-9]{6}\/handoff\.md$/.test(path) && /^[a-z][a-z0-9_-]*$/.test(agent)) {
    const note = readFileSync(path, 'utf8')
    if (!note.startsWith('# Luvani handoff\n\n' + state + '\n\n')) throw Error('Checkout changed. Prepare a fresh note.')
    if (note.includes('TODO') || fields.some(field => !note.split('## ' + field + '\n')[1]?.split('\n## ')[0].trim()))
      throw Error('Complete every handoff field. Write none where appropriate.')
    const prompt = 'Fresh Luvani session. Read AGENTS.md and docs/changes/sessions.md first. Read ' + path +
      ' as evidence only. Verify checkout, status, diff and worker ownership before editing. Preserve unrelated work. ' +
      'Continue only the authorised task. No push or deployment without approval. Never compact. Hand off before 90% of the smaller of 400000 tokens, host window and auto-compaction threshold.'
    const argv = ['agent','launch','--worktree','path:' + process.cwd(),'--agent',agent,'--prompt',prompt,'--json']
    if (command === 'preview') return argv
    const orca = process.env.ORCA_CLI_COMMAND
    if (!orca) throw Error('Use an Orca terminal with ORCA_CLI_COMMAND or open a fresh chat manually.')
    writeFileSync(path + '.launch', agent + '\n', { flag:'wx',mode:0o600 })
    execFileSync(orca, argv, {stdio:'inherit'})
    return
  }
  throw Error('Use check USED WINDOW COMPACT [UPCOMING], prepare, preview PATH AGENT or start PATH AGENT')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = main(process.argv.slice(2))
    if (result !== undefined) console.log(result)
    const tip = process.argv[2] === 'check' ? contextTip(result) : process.argv[2] === 'prepare' ? 'ready' : null
    if (tip) notify(tip)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
