// Loads the real client bundle in a stub browser environment and asserts the
// plugin's public face plus locale parity across every shipped language.
const fs = require('node:fs')
const path = require('node:path')
const dir = process.argv[2]
const src = fs.readFileSync(path.join(dir, 'client.js'), 'utf8')

const sandbox = {}
const store = new Map()
const localStorageStub = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)) },
}
const documentStub = {
  querySelector: () => ({}),
  createElement: () => ({
    dataset: {}, setAttribute() {}, append() {}, addEventListener() {}, remove() {}, style: {},
  }),
  head: { appendChild() {} },
}
const windowStub = {
  __ModuleLoader__: { load(def) { sandbox.def = def } },
  addEventListener() {},
  removeEventListener() {},
}

let failures = 0
function check(label, actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures += 1
    console.log('FAIL', label, 'got', actual, 'expected', expected)
  } else console.log('ok  ', label)
}

const load = new Function('window', 'document', 'localStorage', 'navigator', src)
load(windowStub, documentStub, localStorageStub, {})
const mod = sandbox.def.factory((name) => {
  if (name !== 'react') throw new Error('unexpected require ' + name)
  return {
    createElement: () => null,
    useRef: () => ({ current: null }),
    useState: () => [null, () => {}],
    useEffect: () => {},
    useCallback: f => f,
    useSyncExternalStore: (subscribe, get) => { subscribe(() => {}); return get() },
  }
})

check('module name', mod.name, 'deepseek-sidechat')
check('injects the right services', mod.inject, [
  'slots', 'locale', 'sessions', 'uiConversation', 'sidebarRight', 'sidebarRightTabs',
])
check('apply is a function', typeof mod.apply, 'function')

// Locale key parity: every language must carry every key, with no duplicates.
const blocks = [...src.matchAll(/const (zh|en|ja|es|fr|de|ru|pt) = \{([\s\S]*?)\n    \}/g)]
check('all 8 locales found', blocks.length, 8)
const keysOf = body => [...body.matchAll(/'([a-zA-Z.]+)':/g)].map(m => m[1])
const zhKeys = keysOf(blocks.find(b => b[1] === 'zh')[2])
check('no duplicate Chinese keys', zhKeys.length, new Set(zhKeys).size)
check('Chinese carries the switch copy', zhKeys.includes('sidechat.autosend'), true)
check('Chinese carries the limit copy', zhKeys.includes('sidechat.hint.tooLong'), true)
for (const [, lang, body] of blocks) {
  const keys = keysOf(body)
  const missing = zhKeys.filter(k => !keys.includes(k))
  const extra = keys.filter(k => !zhKeys.includes(k))
  check(`locale ${lang} parity`, { missing, extra, dupes: keys.length - new Set(keys).size },
    { missing: [], extra: [], dupes: 0 })
}

// apply must register without throwing, and must dispose cleanly.
const effects = []
const registrations = []
const ctx = {
  locale: { bind: () => (key) => key, register: () => () => {} },
  effect(fn, label) { const dispose = fn(); effects.push([label, dispose]); return () => {} },
  slots: {
    inject: (_key, cb) => { registrations.push(cb()); return () => {} },
    register: () => () => {},
  },
  sidebarRightTabs: { register: () => () => {} },
  sidebarRight: { openTab() {} },
  uiConversation: { interactions: { register: () => () => {} } },
  sessions: { binding: () => undefined },
}
mod.apply(ctx)
check('apply registered effects', effects.length >= 3, true)
check('apply injected both seats', registrations.length, 2)
const cells = registrations.find(entry => Array.isArray(entry))
check('selection seat registers two cells', Array.isArray(cells) ? cells.length : 0, 2)
check('each cell disposes', (cells ?? []).every(dispose => typeof dispose === 'function'), true)
for (const [label, dispose] of effects) {
  if (typeof dispose === 'function') { try { dispose() } catch (error) { failures += 1; console.log('FAIL dispose', label, error.message) } }
}
console.log('ok   every effect disposed without throwing')

console.log(failures === 0 ? '\nall bundle checks passed' : `\n${failures} check(s) failed`)
process.exit(failures === 0 ? 0 : 1)
