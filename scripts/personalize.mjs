#!/usr/bin/env node
// Fills the publish placeholders with one command, so nobody ships "YOUR-ACCOUNT"
// into a public repository.
//
//   node scripts/personalize.mjs <github-account> ["<author name>"]
//
// Rewrites package.json, README.md, LICENSE and market-index.example.json.
// Idempotent: running it twice with the same arguments changes nothing.

import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

const [, , account, authorName] = process.argv
// GitHub usernames allow letters, digits, hyphens, and underscores, and may not
// begin with a hyphen. Keeping the check loose enough that a real account is
// never refused is the point; it guards against typos and empty input only.
if (account === undefined || !/^[A-Za-z0-9_][A-Za-z0-9_-]*$/.test(account)) {
  console.error('usage: node scripts/personalize.mjs <github-account> ["<author name>"]')
  console.error('the account must be a GitHub username: letters, digits, hyphens, underscores')
  process.exit(1)
}

const author = authorName ?? account
const repoName = 'dsh-plugin-deepseek-sidechat'
const repoUrl = `https://github.com/${account}/${repoName}`

/** Replace every placeholder in one text file; reports whether it changed. */
function rewrite(relative, replacements) {
  const path = join(root, relative)
  const before = readFileSync(path, 'utf8')
  let after = before
  for (const [from, to] of replacements) after = after.split(from).join(to)
  if (after === before) {
    console.log(`unchanged  ${relative}`)
    return
  }
  writeFileSync(path, after)
  console.log(`updated    ${relative}`)
}

const urlReplacements = [
  ['git+https://github.com/YOUR-ACCOUNT/dsh-plugin-deepseek-sidechat.git', `git+${repoUrl}.git`],
  [`${repoUrl}#readme`, `${repoUrl}#readme`],
  [`https://github.com/YOUR-ACCOUNT/${repoName}/issues`, `${repoUrl}/issues`],
  [`https://github.com/YOUR-ACCOUNT/${repoName}`, repoUrl],
]

rewrite('package.json', [...urlReplacements, ['"name": "YOUR NAME"', `"name": ${JSON.stringify(author)}`]])
rewrite('market-index.example.json', [
  ...urlReplacements,
  ['git+https://github.com/YOUR-ACCOUNT/dsh-plugin-deepseek-sidechat.git', `git+${repoUrl}.git`],
  ['"author": "YOUR NAME"', `"author": ${JSON.stringify(author)}`],
])
rewrite('LICENSE', [['Copyright (c) 2026 YOUR NAME', `Copyright (c) 2026 ${author}`]])

// Every README carries the same install addresses, in either language.
const readmeReplacements = [
  ['https://github.com/YOUR-ACCOUNT/dsh-plugin-deepseek-sidechat', repoUrl],
  ['plugin_manager install_bundle https://github.com/YOUR-ACCOUNT/dsh-plugin-deepseek-sidechat',
    `plugin_manager install_bundle ${repoUrl}`],
]
for (const readme of ['README.md', 'README.zh.md']) rewrite(readme, readmeReplacements)

// Report anything still unfilled rather than claiming success. Every file that
// ships is scanned, so a new document cannot silently keep a placeholder.
// PUBLISHING.md is deliberately absent: it documents the placeholders as
// instructions, so naming them there is correct rather than a leftover.
const scanned = ['package.json', 'market-index.example.json', 'LICENSE', 'README.md', 'README.zh.md']
const leftovers = []
for (const file of scanned) {
  let text
  try {
    text = readFileSync(join(root, file), 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') continue
    throw error
  }
  for (const [marker] of text.matchAll(/YOUR-ACCOUNT|YOUR NAME/g)) leftovers.push(`${file}: ${marker}`)
}
if (leftovers.length > 0) {
  console.error('\nstill placeheld:\n  ' + [...new Set(leftovers)].join('\n  '))
  process.exit(1)
}
console.log(`\nready: ${repoUrl}`)
console.log('next: npm test && npm run pack:check')
