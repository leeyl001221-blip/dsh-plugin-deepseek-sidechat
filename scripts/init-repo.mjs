#!/usr/bin/env node
// One local step: fill the publish placeholders, set this repository's commit
// identity, and make the first commit. Nothing leaves the machine.
//
//   node scripts/init-repo.mjs <github-account> "<author name>" "<email>"
//
// The identity is written to .git/config (this repository only), not to the
// global git config, so no other project on this machine changes.

import { execFileSync } from 'node:child_process'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

const [, , account, authorName, email] = process.argv
if (account === undefined || authorName === undefined || email === undefined) {
  console.error('usage: node scripts/init-repo.mjs <github-account> "<author name>" "<email>"')
  process.exit(1)
}

/** Run one git command in the repository root, returning its trimmed stdout. */
function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

/** Run a node script and let its output through; throws on a non-zero exit. */
function node(script, ...args) {
  execFileSync(process.execPath, [script, ...args], { cwd: root, stdio: 'inherit' })
}

console.log('== 1/4 fill the placeholders')
node('scripts/personalize.mjs', account, authorName)

console.log('\n== 2/4 repository identity (this repository only)')
git('config', 'user.name', authorName)
git('config', 'user.email', email)
console.log(`user.name  = ${git('config', 'user.name')}`)
console.log(`user.email = ${git('config', 'user.email')}`)

console.log('\n== 3/4 stage everything')
git('add', '-A')
const staged = git('diff', '--cached', '--name-only')
if (staged === '') {
  console.log('nothing to stage: the tree is already committed')
} else {
  console.log(staged.split('\n').map(line => `  ${line}`).join('\n'))
}

console.log('\n== 4/4 first commit')
const alreadyCommitted = (() => {
  try { git('rev-parse', 'HEAD'); return true } catch { return false }
})()
if (alreadyCommitted && staged === '') {
  console.log('already committed; leaving the history alone')
} else {
  execFileSync('git', ['commit', '-m', 'feat: DeepSeek side chat bundle with auto-send switch'], {
    cwd: root, stdio: 'inherit',
  })
}

console.log('\n--- done. Next, on GitHub:')
console.log('  1. create an EMPTY public repository named dsh-plugin-deepseek-sidechat')
console.log('     (do not add a README, .gitignore, or license)')
console.log('  2. then run:')
console.log(`     git remote add origin https://github.com/${account}/dsh-plugin-deepseek-sidechat.git`)
console.log('     git push -u origin main')
