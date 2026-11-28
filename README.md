# dsh-plugin-deepseek-sidechat

English | [简体中文](README.zh.md)

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) bundle: select text in a conversation,
and beside **引用文本 / Quote text** a second action opens the
[DeepSeek web app](https://chat.deepseek.com) in the right Sidebar column — the same column the file
preview uses. Questions asked there never enter the session, never touch the composer, and never interrupt a
running turn. An auto-send switch decides whether the quoted text is submitted there or just prefilled.

```
选中一段文字  →  [ 引用文本 ]  [ 侧边提问 ]  →  右侧栏打开 DeepSeek，自动发送开关决定是否直接发出
```

![The Ask in sidebar action beside Quote text, and the DeepSeek page open in the right Sidebar](docs/preview.svg)

## Why

Asking a side question normally means either polluting the current conversation, or leaving the app for a
browser tab and losing your place. This keeps the question in a column beside the chat, in DeepSeek's own
web app, with your selection already in its input box.

## What it adds

| Where | What |
|---|---|
| Selection pill in the chat | A second button beside Quote text: **侧边提问 / Ask in sidebar** |
| Right Sidebar | A `DeepSeek 侧边提问` tab type, with its own guide card |
| That tab's toolbar | **自动发送 / Auto-send** switch, Reload, Open in browser |

The quote action is reproduced inside the same pill row, so both buttons sit together in one popover. If
this bundle is disabled, the stock pill returns unchanged.

## Install

**By tool** — the package is published to npm, so its name alone installs it:

```
plugin_manager install_bundle dsh-plugin-deepseek-sidechat
```

**From the app** — open **Plugins → Add plugin** and enter the same package name:

```
dsh-plugin-deepseek-sidechat
```

**From a local clone** — clone it, then **Plugins → Add plugin** and choose the folder. Local directory
installation links the checkout, so editing `client.js` and toggling the plugin's row reloads it.

Installation succeeds only when the result says `application: applied`; `warnings` and the plugin row's
`fiberPhase` are what decide whether it is live.

## Limits worth knowing

- **800 characters.** DeepSeek's web app only auto-submits a URL-prefilled prompt of up to 800 characters.
  A longer selection is prefilled but not sent, and the panel says so. This is DeepSeek's own rule, not a
  choice made here.
- **Desktop vs web.** In the packaged Desktop app the page runs in an isolated Electron guest: the main
  process leases it, so `chat.deepseek.com`'s `frame-ancestors 'none'` does not apply. A plain `dsh web`
  browser deployment cannot embed that site at all, so the panel explains this and **Open in browser** is
  the usable path there.
- **Version coupling.** Verified against DSH `0.2.2-rc.5`. The bundle reads four host contracts: the
  `conversation.chat.text-interaction` keyed slot (lowest `priority` wins a cell), `ctx.sidebarRight.openTab`
  for page kinds, the `sidebar.right.pane.tab` keyed seat, and `window.dshDesktop.browser` (protocol 1) for
  the desktop guest. A DSH release that changes one of them needs a matching change here. No `engines.dsh`
  is declared — matching the shipped bundles — so installation is not version-gated; a mismatch shows up at
  runtime instead.

### The Sidebar asks for a DeepSeek login again after every restart

This is a DSH desktop design choice, not a plugin defect. Its sidebar browser uses an **in-memory** Electron
partition (`dsh-sidebar-browser-${randomUUID()}` in `main.js`), with no `persist:` prefix. When the main process
restarts, a new UUID is generated and the DeepSeek login is gone. DSH's own browser tab behaves the same way.
The plugin can only take whatever partition the main process hands it through `bridge.acquire()`; it cannot
make that partition persistent on its own.

To keep the login across restarts you must patch the DSH main process file (**a system-level change; do it at
your own risk**). Verified on DSH `0.2.2-rc.5`:

1. Locate `<DSH install>\resources\app\lib\main.js` and back it up.
2. Find the single line:
   ```js
   partition = `dsh-sidebar-browser-${randomUUID()}`;
   ```
3. Replace it with a disk-backed partition keyed by the workspace:
   ```js
   partition = `persist:dsh-sidebar-browser-${createHash("sha256").update(workspace).digest("hex").slice(0, 32)}`;
   ```
   `createHash` is already imported from `node:crypto` at the top of that file; this matches DSH's own
   persistent-partition style.
4. Verify with `node --check main.js`, then fully restart DSH. You still log in once; after that the session
   survives restarts.

**Costs and risks:** the login cookie is written to disk and becomes readable by other processes under the
same Windows user; DSH updates overwrite the patch and it must be reapplied; you are editing an installed
program's directory and should confirm permissions and keep a backup.

To avoid maintaining this by hand, see **`tools/persistent-login/`** in this repository: it auto-detects the DSH
install, checks permissions, and creates a scheduled task (logon + every 6 hours) that reapplies the patch, with
uninstall/rollback scripts. See that directory's README. **It is an optional system-level tool, separate from the
plugin, and comes with no warranty.**

## Disclaimer

Read this section before using the plugin.

- **Not an official project.** This bundle is written and maintained by a third party and is not affiliated
  with, endorsed by, sponsored by, or reviewed by DeepSeek. "DeepSeek" and its marks belong to their owners
  and are used here only to name the site this plugin connects to. This repository contains none of
  DeepSeek's code or assets.
- **Your selected text leaves your machine.** The plugin encodes the selection into a
  `chat.deepseek.com` URL parameter (`?q=`) and loads that page, so **that text is sent to DeepSeek's
  servers** with the request; with auto-send on, it is also submitted as a question. This is how the
  feature works, not a setting that can be turned off. **Do not select material you would not hand to a
  third party** — credentials, personal data, customer records, or anything under a confidentiality
  obligation.
- **Your conduct on the target site is governed by that site.** The Sidebar loads DeepSeek's own web app;
  your use of it, your account, and its data retention are covered by DeepSeek's terms of service and
  privacy policy, which this plugin neither participates in nor accepts on your behalf. The plugin does not
  read, log, or upload the panel's conversation; the only local state is the switch
  (`localStorage` key `dsh.sidechat.autosend`).
- **Provided as is, without warranty of any kind.** Released under the MIT license with no warranty of
  merchantability, fitness for a particular purpose, or freedom from interruption or error. The author
  accepts no liability for any direct or indirect loss arising from use of this plugin, including but not
  limited to data loss, an interrupted conversation, content received by a third party, or an account
  restriction.
- **It may stop working at any time.** The plugin depends on DSH's host contracts and on DeepSeek's web app
  behavior, and either may change without notice — the panel may go blank, the button may disappear, or
  auto-send may stop taking effect. That is the inherent risk of this kind of integration, not a hidden
  defect.
- **Judge compliance for yourself.** Before deploying this in a regulated, controlled, or
  confidentiality-bound environment, confirm for yourself that sending conversation text to a third-party
  website is permitted under the rules that apply to you.

## How it works

`client.js` is the whole feature; `index.js` is an empty Host half on purpose, since nothing here needs Host
services.

- It registers two entries in the `conversation.chat.text-interaction` keyed slot. The `quote` cell renders
  both buttons, at priority `-1` so it wins that cell from the shipped `message-quotes` plugin, which stays
  installed and simply stops being the rendered occupant.
- The panel is a right-Sidebar page type (`keepMounted: true`), so switching tabs or collapsing the column
  does not reload the page and does not discard DeepSeek's own conversation.
- Whether a question is submitted is decided when you click, and travels with the question as navigation
  params. Flipping the switch afterwards cannot resend anything, and the remembered address for a reload has
  the `autosend` flag stripped, so **Reload** can never ask the same question twice.
- Styling uses only `--dsw-alias-*` theme tokens, in an injected stylesheet removed on dispose. No Harness
  client package is imported as a module; the only module request is `react`, which the page already has.

## Development

```sh
npm test              # behaviour tests for the address planner + bundle checks
npm run pack:check    # the exact tarball file list
```

The tests lift the real helpers out of `client.js` rather than restating them, so they cannot drift from the
implementation. They cover the auto-send boundary at 800 characters, truncation at 4000, surrogate-safe
encoding (including a cut that lands inside an emoji), the reload guard, 8-locale key parity, and that
`apply` registers and disposes cleanly.

CI runs those on every push and pull request, plus a syntax check and a check that the packed tarball
contains everything the manifest promises.

## License

[MIT](LICENSE). The icon and preview artwork in this repository are original to it.
