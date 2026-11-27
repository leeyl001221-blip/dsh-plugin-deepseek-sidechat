// Behavioural checks for the side-chat address planner and its reload guard.
// The helpers are lifted from the real source text, so the test cannot drift.
const fs = require('node:fs')
const path = require('node:path')
const dir = process.argv[2]
const src = fs.readFileSync(path.join(dir, 'client.js'), 'utf8')

function slice(startMarker, endMarker) {
  const start = src.indexOf(startMarker)
  if (start < 0) throw new Error('missing ' + startMarker)
  const end = src.indexOf(endMarker, start)
  if (end < 0) throw new Error('missing end for ' + startMarker)
  return src.slice(start, end)
}

const constants = slice('const PREFILL_LIMIT', '/** Preference key:')
const helpers = slice('function wellFormed', '/**\n     * Build the popover body')

const factory = new Function(
  "const DEEPSEEK_HOME = 'https://chat.deepseek.com/';\n" + constants + helpers
    + '; return { wellFormed, planAddress, withoutAutoSend, PREFILL_LIMIT, AUTOSEND_LIMIT }',
)
const { planAddress, withoutAutoSend, PREFILL_LIMIT, AUTOSEND_LIMIT } = factory()

let failures = 0
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (!ok) { failures += 1; console.log('FAIL', label, '\n  got     ', actual, '\n  expected', expected) }
  else console.log('ok  ', label)
}

const HOME = 'https://chat.deepseek.com/'

// --- switch off: prefill only ------------------------------------------------
check('off, short text', planAddress('hello', false),
  { url: HOME + '?q=hello', submits: false, tooLong: false })
check('off, empty', planAddress('', false), { url: HOME, submits: false, tooLong: false })
check('off, whitespace only', planAddress('   \n ', false), { url: HOME, submits: false, tooLong: false })
check('off, long text is not "too long"', planAddress('a'.repeat(AUTOSEND_LIMIT + 1), false).tooLong, true)

// --- switch on: submits ------------------------------------------------------
check('on, short text', planAddress('hello', true),
  { url: HOME + '?q=hello&autosend=1', submits: true, tooLong: false })
check('on, exactly at the limit', planAddress('a'.repeat(AUTOSEND_LIMIT), true).submits, true)
check('on, one past the limit', planAddress('a'.repeat(AUTOSEND_LIMIT + 1), true).submits, false)
check('on, past the limit keeps the text', planAddress('a'.repeat(AUTOSEND_LIMIT + 1), true).url,
  HOME + '?q=' + 'a'.repeat(AUTOSEND_LIMIT + 1))
check('on, past the limit is reported', planAddress('a'.repeat(AUTOSEND_LIMIT + 1), true).tooLong, true)

// --- long selection: truncated for the address, never submitted --------------
const huge = planAddress('b'.repeat(PREFILL_LIMIT + 500), true)
check('huge text is truncated', huge.url.length, HOME.length + '?q='.length + PREFILL_LIMIT)
check('huge text is not submitted', huge.submits, false)
check('huge text is reported', huge.tooLong, true)

// --- encoding ----------------------------------------------------------------
check('encodes & and ?', planAddress('a&b?c=d', false).url, HOME + '?q=a%26b%3Fc%3Dd')
check('encodes newlines', planAddress('line1\nline2', false).url, HOME + '?q=line1%0Aline2')
check('keeps a paired surrogate', planAddress('ok 😀', false).url, HOME + '?q=ok%20%F0%9F%98%80')
check('lone high surrogate is replaced', planAddress('abc\uD83D', false).url, HOME + '?q=abc%EF%BF%BD')
check('lone low surrogate is replaced', planAddress('\uDE00abc', false).url, HOME + '?q=%EF%BF%BDabc')
check('trims before measuring', planAddress('  hi  ', true).url, HOME + '?q=hi&autosend=1')

// --- the cut itself lands inside an emoji ------------------------------------
// The cut happens before the surrogate repair; this is the case that used to
// drop the whole selection and fall back to the bare home page.
const splitByCut = 'x'.repeat(PREFILL_LIMIT - 1) + '😀' + 'y'.repeat(60)
const cutPlan = planAddress(splitByCut, true)
check('cut through an emoji keeps the text', cutPlan.url.startsWith(HOME + '?q='), true)
check('cut through an emoji keeps the prefix', cutPlan.url.includes('x'.repeat(PREFILL_LIMIT - 1)), true)
check('cut through an emoji is not submitted', cutPlan.submits, false)
check('cut through an emoji is reported as long', cutPlan.tooLong, true)

// The same hazard just past the auto-send limit.
const splitNearLimit = 'x'.repeat(AUTOSEND_LIMIT - 1) + '😀' + 'tail'
const nearPlan = planAddress(splitNearLimit, true)
check('cut near the limit keeps the text', nearPlan.url.startsWith(HOME + '?q='), true)

// --- reload guard ------------------------------------------------------------
check('withoutAutoSend strips the flag', withoutAutoSend(HOME + '?q=hi&autosend=1'), HOME + '?q=hi')
check('withoutAutoSend strips a leading flag', withoutAutoSend(HOME + '?autosend=1&q=hi'), HOME + '?q=hi')
check('withoutAutoSend leaves a plain address', withoutAutoSend(HOME + '?q=hi'), HOME + '?q=hi')
check('withoutAutoSend leaves the home page', withoutAutoSend(HOME), HOME)
check('withoutAutoSend is idempotent', withoutAutoSend(withoutAutoSend(HOME + '?q=hi&autosend=1')),
  HOME + '?q=hi')
check('withoutAutoSend tolerates undefined', withoutAutoSend(undefined), HOME)
// The kept address must not submit, and must still carry the question.
const kept = withoutAutoSend(planAddress('hello', true).url)
check('kept address keeps the question', kept, HOME + '?q=hello')
check('kept address cannot resubmit', kept.includes('autosend'), false)

console.log(failures === 0 ? '\nall planner checks passed' : `\n${failures} check(s) failed`)
process.exit(failures === 0 ? 0 : 1)
