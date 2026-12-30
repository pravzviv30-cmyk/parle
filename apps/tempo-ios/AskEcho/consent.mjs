// A pairing ticket is this private relay's only authenticated identity.
import { createHash } from 'node:crypto'
import { closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync } from 'node:fs'
import { userInfo } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const consentVersion = 'luvani-ai-2026-12-v3'
export const consentBodyLimit = 512

export function receiptId(value) {
  if (typeof value !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) return null
  return value.toLowerCase()
}

export function validateGrant(value, raw) {
  // No scalar in this fixed envelope contains a colon. Count the separators
  // too, since JSON.parse would silently discard duplicate permission fields.
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 4 ||
      raw.split(':').length !== 5 || value.version !== consentVersion ||
      value.ageConfirmed !== true || value.aiConsent !== true || !receiptId(value.receipt))
    throw new Error('Invalid consent')
  return receiptId(value.receipt)
}

function privateDirectory() {
  const home = userInfo().homedir
  return process.platform === 'darwin'
    ? join(home, 'Library', 'Application Support', 'Luvani-AskEcho')
    : join(home, '.local', 'share', 'luvani-ask-echo')
}

// Only the owner may use this directory, including SQLite's journal files.
// Tests can pass a private temporary directory or inject an in-memory DB.
export function openConsentDatabase(directory = privateDirectory()) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const ownerOnly = stat => stat.uid === process.getuid() && (stat.mode & 0o077) === 0
  const dir = lstatSync(directory)
  if (!dir.isDirectory() || !ownerOnly(dir)) throw new Error('Private consent directory required')
  const path = join(directory, 'consent.sqlite')
  const fd = openSync(path, constants.O_RDWR | constants.O_CREAT | constants.O_NOFOLLOW, 0o600)
  try {
    const file = fstatSync(fd)
    if (!file.isFile() || file.nlink !== 1 || !ownerOnly(file)) throw new Error('Private consent file required')
  } finally {
    closeSync(fd)
  }
  return new DatabaseSync(path, { timeout: 1000 })
}

const digest = value => createHash('sha256').update(value).digest('hex')

export function consentLedger(db, token) {
  db.exec(`
    PRAGMA trusted_schema = OFF;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS consent (
      ticket TEXT NOT NULL,
      receipt TEXT NOT NULL,
      version TEXT NOT NULL,
      age_confirmed_ms INTEGER,
      ai_opted_in_ms INTEGER,
      withdrawn_ms INTEGER,
      PRIMARY KEY (ticket, receipt),
      CHECK (withdrawn_ms IS NOT NULL OR (age_confirmed_ms IS NOT NULL AND ai_opted_in_ms IS NOT NULL))
    ) STRICT;
    CREATE UNIQUE INDEX IF NOT EXISTS active_per_ticket ON consent(ticket) WHERE withdrawn_ms IS NULL;
  `)
  const ticket = digest('echo:ticket:' + token)
  const key = receipt => digest('echo:receipt:' + ticket + ':' + receipt)
  const find = db.prepare(`SELECT version, age_confirmed_ms, ai_opted_in_ms, withdrawn_ms
    FROM consent WHERE ticket = ? AND receipt = ?`)
  const supersede = db.prepare('UPDATE consent SET withdrawn_ms = ? WHERE ticket = ? AND withdrawn_ms IS NULL')
  const insert = db.prepare(`INSERT INTO consent (ticket, receipt, version, age_confirmed_ms, ai_opted_in_ms)
    VALUES (?, ?, ?, ?, ?)`)
  const revoke = db.prepare(`INSERT INTO consent (ticket, receipt, version, withdrawn_ms) VALUES (?, ?, ?, ?)
    ON CONFLICT (ticket, receipt) DO UPDATE SET withdrawn_ms = excluded.withdrawn_ms WHERE withdrawn_ms IS NULL`)
  const current = row => row?.version === consentVersion && row.age_confirmed_ms != null &&
    row.ai_opted_in_ms != null && row.withdrawn_ms === null
  // If SQLite becomes read-only, keep a failed withdrawal blocked in this
  // process. Only a successful retry can acknowledge durable withdrawal.
  const undelivered = new Set()
  return {
    allows(receipt) {
      const id = key(receipt)
      return !undelivered.has(id) && current(find.get(ticket, id))
    },
    grant(receipt) {
      const id = key(receipt)
      if (undelivered.has(id)) return false
      db.exec('BEGIN IMMEDIATE')
      try {
        const prior = find.get(ticket, id)
        // Repeating a grant cannot resurrect a revoked or obsolete receipt.
        if (!prior) {
          const now = Date.now()
          supersede.run(now, ticket)
          insert.run(ticket, id, consentVersion, now, now)
        }
        db.exec('COMMIT')
        return !prior || current(prior)
      } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK')
        throw error
      }
    },
    withdraw(receipt) {
      // A DELETE can arrive before its corresponding POST.
      const id = key(receipt)
      undelivered.add(id)
      revoke.run(ticket, id, consentVersion, Date.now())
      undelivered.delete(id)
    }
  }
}
