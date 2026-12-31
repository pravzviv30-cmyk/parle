import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { budget } from './session.mjs'
import { roles, brief, contextTip } from './team.mjs'

test('every role has a bounded brief and context warnings respect smaller hosts', () => {
  assert.equal(roles.size,8)
  for (const role of roles.keys()) {
    const spec = brief(role,'Check a draw')
    assert.match(spec,/Check a draw/)
    assert.match(spec,/400K/)
    assert.match(spec,/Read-only/)
  }
  assert.throws(()=>brief('constructor','oops'))
  assert.equal(contextTip(budget('100','128000','off')),undefined)
  assert.equal(contextTip(budget('80000','128000','100000')),'prepare')
  assert.equal(contextTip(budget('90000','128000','100000')),'transfer')
  assert.equal(contextTip(budget('unknown','128000','off')),'unknown')
})

test('reserve space for tools, replies and the handoff before the smallest boundary', () => {
  for (const [window, compact, cap] of [['1000000','off',400000],['128000','off',128000],['200000','100000',100000]]) {
    const check = (used, next=0) => budget(String(used),window,compact,String(next)).action
    assert.equal(check(cap*.8-1),'continue')
    assert.equal(check(cap*.8),'prepare handoff')
    assert.equal(check(cap*.8,cap*.1),'hand off now')
    assert.equal(check(cap),'stop')
  }
  assert.match(budget('unknown','100000','off').action,/checkpoint/)
  assert.equal(budget('370000','unknown','unknown').action,'hand off now')
  assert.throws(()=>budget('-1','100000','off'))
})

test('a fresh Orca launch carries a path only and rejects stale, incomplete and duplicate launches', t => {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(),'luvani-session-')))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const stub = join(cwd,'mock-orca')
  writeFileSync(stub,'#!/bin/sh\nprintf "%s\\n" "$@"\n',{mode:0o700})
  const run = (bin,...args) => execFileSync(bin,args,{cwd,env:{...process.env,LUVANI_QUIET:'1',ORCA_CLI_COMMAND:stub,ORCA_TERMINAL_HANDLE:'term_fixture'},
    stdio:['ignore','pipe','pipe'],encoding:'utf8'}).trim()
  const cli = (...args) => run(process.execPath,fileURLToPath(new URL('./session.mjs',import.meta.url)),...args)
  const team = (...args) => run(process.execPath,fileURLToPath(new URL('./team.mjs',import.meta.url)),...args)
  assert.match(team('split','vertical'),/term_fixture\n--direction\nvertical/)
  assert.throws(()=>team('split','invalid'))
  run('git','init','-q')
  const commit = () => run('git','-c','user.name=Test','-c','user.email=test@example.org','-c','commit.gpgsign=false','commit','--allow-empty','-qm','test')
  commit()
  const path = cli('prepare')
  const start = () => cli('start',path,'codex')
  assert.throws(start,/Complete every/)
  const file = join(cwd,path)
  writeFileSync(file,readFileSync(file,'utf8').replaceAll('TODO','private fixture'))
  assert.match(cli('preview',path,'codex'),/agent/)
  const result = start()
  assert.ok(result.includes(path) && result.includes('path:'+cwd) && !result.includes('private fixture'))
  assert.throws(start,/EEXIST/)
  commit()
  assert.throws(start,/Checkout changed/)
})
