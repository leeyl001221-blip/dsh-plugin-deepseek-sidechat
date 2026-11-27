window.__ModuleLoader__.load({
  id: 'dsh-plugin-deepseek-sidechat',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace owned by this plugin. */
    const NS = 'sidechat'
    /** Right-Sidebar page kind opened by the extra selection action. */
    const KIND = 'deepseek-sidechat'
    /** Tab-type identity, which is also the keyed seat key for its body. */
    const TYPE_ID = 'dsh-plugin-deepseek-sidechat'
    /** Text-interaction id; it doubles as the keyed surface key when it opens the popover. */
    const INTERACTION_ID = 'sidechat'
    /** The page this panel asks questions in. */
    const DEEPSEEK_HOME = 'https://chat.deepseek.com/'
    /** Storage identity of the desktop guest partition shared by every side-chat panel. */
    const WORKSPACE_KEY = 'dsh-deepseek-sidechat'
    /** Cell priority that wins the shipped `quote` cell: a keyed cell renders its lowest priority. */
    const CELL_PRIORITY = -1

    const css = {
      row: 'dshSidechat_row',
      action: 'dshSidechat_action',
      accent: 'dshSidechat_accent',
      root: 'dshSidechat_root',
      toolbar: 'dshSidechat_toolbar',
      tool: 'dshSidechat_tool',
      switch: 'dshSidechat_switch',
      knob: 'dshSidechat_knob',
      hint: 'dshSidechat_hint',
      stage: 'dshSidechat_stage',
      view: 'dshSidechat_view',
      notice: 'dshSidechat_notice',
      failure: 'dshSidechat_failure',
    }

    const stylesheet = [
      '.' + css.row + '{display:inline-flex;align-items:center;gap:6px;width:max-content}',
      // The same token treatment as the shipped quote pill, so both buttons read
      // as one row of the host's own floating controls in either theme.
      '.' + css.action + '{padding:5px 10px;border:none;border-radius:999px;corner-shape:round;',
      'background:var(--dsw-alias-button-floating-fill,var(--dsw-alias-bg-overlay));',
      '--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);',
      'box-shadow:var(--dsw-elevation-panel);',
      'color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:18px;cursor:pointer}',
      '.' + css.action + ':focus-visible{background:var(--dsw-alias-button-floating-hover,var(--dsw-alias-bg-layer-2))}',
      '@media (hover:hover){.' + css.action + ':hover{',
      'background:var(--dsw-alias-button-floating-hover,var(--dsw-alias-bg-layer-2))}}',
      // The one difference between the two buttons: this one is the accent.
      '.' + css.accent + '{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary))}',
      '.' + css.root + '{display:flex;flex:1 1 auto;flex-direction:column;height:100%;min-height:0;',
      'color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base)}',
      '.' + css.toolbar + '{display:flex;flex:0 0 auto;align-items:center;gap:4px;box-sizing:border-box;',
      'height:34px;padding:3px 6px;border-bottom:.5px solid var(--dsw-alias-border-l1)}',
      '.' + css.tool + '{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;height:26px;',
      'padding:0 8px;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:12px;background:transparent;',
      'border:0;border-radius:6px;cursor:pointer}',
      '.' + css.tool + ':focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '@media (hover:hover){.' + css.tool + ':hover{color:var(--dsw-alias-label-primary);',
      'background:var(--dsw-alias-bg-layer-1)}}',
      '.' + css.hint + '{flex:1 1 auto;min-width:0;overflow:hidden;color:var(--dsw-alias-label-secondary);',
      'font-family:inherit;font-size:11px;text-align:right;text-overflow:ellipsis;white-space:nowrap}',
      // A compact switch in the panel's toolbar: label, track, knob.
      '.' + css.switch + '{display:inline-flex;flex:0 0 auto;align-items:center;gap:5px;height:26px;padding:0 8px;',
      'color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:12px;background:transparent;',
      'border:0;border-radius:6px;cursor:pointer}',
      '.' + css.switch + ':focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '@media (hover:hover){.' + css.switch + ':hover{color:var(--dsw-alias-label-primary);',
      'background:var(--dsw-alias-bg-layer-1)}}',
      '.' + css.switch + '[aria-checked=true]{color:var(--dsw-alias-label-primary)}',
      '.' + css.knob + '{position:relative;display:inline-block;flex:0 0 auto;width:22px;height:12px;',
      'box-sizing:border-box;background:var(--dsw-alias-border-l2);border-radius:999px;',
      'transition:background 120ms ease}',
      '.' + css.knob + '::after{content:"";position:absolute;top:2px;left:2px;width:8px;height:8px;',
      'background:var(--dsw-alias-bg-base);border-radius:999px;transition:transform 120ms ease}',
      '.' + css.switch + '[aria-checked=true] .' + css.knob + '{',
      'background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary))}',
      '.' + css.switch + '[aria-checked=true] .' + css.knob + '::after{transform:translateX(10px)}',
      '@media (prefers-reduced-motion:reduce){.' + css.knob + ',.' + css.knob + '::after{transition:none}}',
      '.' + css.stage + '{position:relative;display:flex;flex:1 1 auto;flex-direction:column;min-width:0;min-height:0}',
      '.' + css.view + '{display:flex;flex:1 1 auto;width:100%;height:100%;min-width:0;min-height:0;border:0;',
      'background:var(--dsw-alias-bg-base);-webkit-app-region:no-drag}',
      'html:has([data-dockkit-pointer]) .' + css.view + '{pointer-events:none}',
      '.' + css.notice + '{flex:0 0 auto;margin:0;padding:5px 10px;color:var(--dsw-alias-label-secondary);',
      'font-family:inherit;font-size:11px;line-height:16px;background:var(--dsw-alias-bg-layer-1);',
      'border-top:.5px solid var(--dsw-alias-border-l1)}',
      '.' + css.failure + '{flex:0 0 auto;margin:0;padding:5px 10px;color:var(--dsw-alias-state-error-primary);',
      'font-family:inherit;font-size:11px;line-height:16px}',
    ].join('')

    /** Keep a press on the floating pill from clearing the selection it acts on. */
    const keepSelection = (event) => { event.preventDefault() }

    /**
     * Read the desktop browser bridge, which only the packaged desktop app exposes.
     * @returns the bridge, or undefined in a browser deployment.
     */
    function desktopBridge() {
      if (typeof window === 'undefined') return undefined
      const carrier = window.dshDesktop
      if (carrier === undefined || carrier === null || carrier.protocolVersion !== 1) return undefined
      return carrier.browser === undefined || carrier.browser === null ? undefined : carrier.browser
    }

    /** Longest selection carried in the page address; past it the page itself would truncate. */
    const PREFILL_LIMIT = 4000
    /**
     * Longest prompt DeepSeek submits on its own with `autosend=1`. The page
     * checks this length itself, so the flag is only added under it.
     */
    const AUTOSEND_LIMIT = 800
    /** Preference key: send the quoted text without a second click. */
    const AUTOSEND_KEY = 'dsh.sidechat.autosend'

    /**
     * The auto-send preference, observable so every panel's switch agrees.
     * Stored per browser profile; a blocked storage keeps the in-memory value.
     */
    const autoSendPreference = (() => {
      let value = false
      try {
        value = typeof localStorage !== 'undefined' && localStorage.getItem(AUTOSEND_KEY) === 'on'
      } catch (_error) { /* storage is unavailable; start off */ }
      const listeners = new Set()
      return {
        getSnapshot: () => value,
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set(next) {
          if (value === next) return
          value = next
          try {
            localStorage.setItem(AUTOSEND_KEY, next ? 'on' : 'off')
          } catch (_error) { /* the switch still applies for this window */ }
          for (const listener of [...listeners]) {
            try { listener() } catch (error) { console.error('sidechat preference listener failed', error) }
          }
        },
        /** Follow another window's write, so two windows never disagree. */
        adopt(stored) {
          const next = stored === 'on'
          if (value === next) return
          value = next
          for (const listener of [...listeners]) {
            try { listener() } catch (error) { console.error('sidechat preference listener failed', error) }
          }
        },
      }
    })()

    // A second window changing the switch must reach this one. The listener is
    // only useful while the plugin is loaded, so it lives on the plugin's effect.
    function watchAutoSend() {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
      const onStorage = (event) => {
        if (event.key !== AUTOSEND_KEY && event.key !== null) return
        try {
          autoSendPreference.adopt(typeof localStorage === 'undefined' ? 'off' : localStorage.getItem(AUTOSEND_KEY))
        } catch (_error) { /* storage is unavailable; nothing to follow */ }
      }
      window.addEventListener('storage', onStorage)
      return () => { window.removeEventListener('storage', onStorage) }
    }

    /** Subscribe a component to the auto-send preference. */
    function useAutoSend() {
      return React.useSyncExternalStore(
        autoSendPreference.subscribe,
        autoSendPreference.getSnapshot,
        autoSendPreference.getSnapshot,
      )
    }

    /**
     * Replace unpaired surrogates, which `encodeURIComponent` rejects.
     * @param text - raw text whose edges may split a surrogate pair.
     * @returns the same text with each lone surrogate standing in as U+FFFD.
     */
    function wellFormed(text) {
      return text.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/gu, '\uFFFD')
    }

    /**
     * Build the address for one question and say whether the page will submit it.
     * Without auto-send the page leaves the text in its input box for the user to
     * send; with it, the page submits the text as soon as it boots.
     *
     * The text is cut to the address limit FIRST and repaired afterwards, because
     * the cut itself can land between the two halves of a surrogate pair: doing it
     * the other way round throws, and the whole selection would be dropped.
     * Never throws: it runs during render, where a throw would blank the panel.
     * @param prompt - selected conversation text, used verbatim up to the limit.
     * @param autoSend - whether the user asked for the text to be sent at once.
     * @returns the address to load, whether loading it submits the text, and
     *   whether the selection was too long for auto-send.
     */
    function planAddress(prompt, autoSend) {
      const raw = typeof prompt === 'string' ? prompt.trim() : ''
      const body = wellFormed(raw.slice(0, PREFILL_LIMIT))
      if (body === '') return { url: DEEPSEEK_HOME, submits: false, tooLong: false }
      // Measured the way the page measures it, so the flag is never sent for
      // text the page would decline to submit; such text waits in the input box.
      const tooLong = raw.length > AUTOSEND_LIMIT
      const submits = autoSend === true && !tooLong
      try {
        return {
          url: DEEPSEEK_HOME + '?q=' + encodeURIComponent(body) + (submits ? '&autosend=1' : ''),
          submits,
          tooLong,
        }
      } catch (_error) {
        return { url: DEEPSEEK_HOME, submits: false, tooLong }
      }
    }

    /**
     * The address with the submit flag removed.
     * A submitted question must never be submitted twice: reloading its address
     * would ask DeepSeek the same thing again, so anything that reloads the panel
     * works from this form instead.
     * @param url - an address this plugin built.
     * @returns the same address without `autosend`.
     */
    function withoutAutoSend(url) {
      return typeof url === 'string' ? url.replace(/([?&])autosend=1(&|$)/u, (_match, lead, tail) => tail === '&' ? lead : '') : DEEPSEEK_HOME
    }

    /**
     * Build the popover body: the quote action, reproduced so both actions share
     * one pill row, and the side-chat action beside it.
     * @param openSideChat - opens the right-Sidebar panel for one question.
     * @returns the slot component.
     */
    function createSelectionActions(openSideChat) {
      return function SelectionActions(props) {
        const { dismiss, readText, clearSelection, inputActions, useSession, t } = props
        const enabled = useSession(session => !session.removed
          && (session.subagent === null || session.subagent.address.mode === 'continuable'))
        const autoSend = useAutoSend()
        React.useEffect(() => { if (!enabled) dismiss() }, [enabled, dismiss])
        if (!enabled) return null
        return h('div', { className: css.row },
          h('button', {
            type: 'button',
            className: css.action,
            'aria-label': t('sidechat.quote'),
            onPointerDown: keepSelection,
            onClick: () => {
              const text = readText()
              if (text === null) { dismiss(); return }
              if (!inputActions.insertQuote(text)) return
              clearSelection()
              dismiss()
            },
          }, t('sidechat.quote')),
          h('button', {
            // The label stays put so the button means one thing; only the
            // tooltip says what the switch will add.
            type: 'button',
            className: css.action + ' ' + css.accent,
            'aria-label': t('sidechat.ask'),
            title: t(autoSend ? 'sidechat.ask.sending' : 'sidechat.ask'),
            onPointerDown: keepSelection,
            onClick: () => {
              const text = readText()
              dismiss()
              if (text === null) return
              clearSelection()
              openSideChat(text)
            },
          }, t('sidechat.ask')))
      }
    }

    /**
     * Desktop guest frame: one Electron webview bound to a main-approved lease,
     * the only way this application may render a foreign page.
     * @param bridge - the desktop browser bridge.
     * @param container - element the guest is appended to.
     * @param report - status callback carrying a phase and an optional detail.
     * @returns load, reload, address, and disposal operations.
     */
    function createDesktopFrame(bridge, container, report) {
      const state = {
        element: null,
        lease: null,
        unsubscribe: null,
        ready: false,
        disposed: false,
        pending: null,
        current: DEEPSEEK_HOME,
        serial: 0,
        /** Set by a failed navigation so the next attempt with the same address still runs. */
        failed: false,
      }

      const flush = () => {
        if (!state.ready || state.pending === null || state.element === null) return
        const url = state.pending
        state.pending = null
        // Anything that navigates again after this point — the toolbar's reload,
        // a crashed guest being replaced — must not submit the same question a
        // second time, so the address kept for those paths drops the flag.
        state.current = withoutAutoSend(url)
        const serial = ++state.serial
        report('loading')
        let loading
        try {
          loading = state.element.loadURL(url)
        } catch (error) {
          // A destroyed guest cannot navigate; say so instead of throwing out of
          // the effect that asked for this load.
          if (!state.disposed) report('failed', error instanceof Error ? error.message : String(error))
          return
        }
        if (loading !== null && typeof loading.then === 'function') {
          loading.then(() => {
            if (state.disposed || state.serial !== serial) return
            state.failed = false
            report('ready')
          }, (error) => {
            // A slower earlier navigation must not overwrite the state of the
            // page the user is looking at now.
            if (state.disposed || state.serial !== serial) return
            state.failed = true
            report('failed', error instanceof Error ? error.message : String(error))
          })
        }
      }

      const createGuest = () => {
        if (state.disposed) return
        bridge.acquire(WORKSPACE_KEY).then((reservation) => {
          if (state.disposed) {
            Promise.resolve(bridge.release(reservation.lease)).catch(() => {})
            return
          }
          state.lease = reservation.lease
          const element = document.createElement('webview')
          element.className = css.view
          element.setAttribute('partition', reservation.partition)
          element.setAttribute('name', reservation.lease)
          element.setAttribute('allowpopups', '')
          element.setAttribute('src', 'about:blank#' + reservation.lease)
          element.addEventListener('dom-ready', () => {
            state.ready = true
            report('ready')
            flush()
          })
          element.addEventListener('did-fail-load', (event) => {
            if (event.isMainFrame === false || event.errorCode === -3) return
            state.failed = true
            report('failed', String(event.errorDescription || event.errorCode || ''))
          })
          // A crashed guest never recovers on its own: replace it and reload the
          // address the panel was showing.
          for (const name of ['render-process-gone', 'destroyed']) {
            element.addEventListener(name, () => {
              if (state.disposed || state.element !== element) return
              state.element = null
              state.ready = false
              element.remove()
              const lease = state.lease
              state.lease = null
              if (lease !== null) Promise.resolve(bridge.release(lease)).catch(() => {})
              state.pending = state.current
              createGuest()
            })
          }
          // A link the page opens in a new window stays inside this guest: the
          // shell denies the popup and hands the address back here instead.
          state.unsubscribe = bridge.onOpenRequested(reservation.lease, (url) => {
            if (state.disposed || state.element !== element) return
            state.pending = url
            flush()
          })
          element.addEventListener('did-navigate', () => {
            try {
              const url = element.getURL()
              // The observed address also loses the submit flag: a user reload of
              // the page must not ask the same question again.
              if (typeof url === 'string' && url !== '') state.current = withoutAutoSend(url)
            } catch (_error) { /* the guest is being replaced */ }
          })
          state.element = element
          container.append(element)
          flush()
        }).catch((error) => {
          if (!state.disposed) report('failed', error instanceof Error ? error.message : String(error))
        })
      }

      createGuest()

      return {
        load(url) {
          state.pending = url
          state.current = withoutAutoSend(url)
          flush()
        },
        reload() {
          // Re-issue the address: after a failed first navigation the guest
          // document is still the bootstrap one, so `element.reload()` would
          // reload `about:blank` and never reach the page. The flag is already
          // gone from `state.current`, so this never resubmits.
          state.pending = state.current
          flush()
        },
        address() { return state.current },
        failed() { return state.failed },
        dispose() {
          state.disposed = true
          const element = state.element
          const lease = state.lease
          const unsubscribe = state.unsubscribe
          state.element = null
          state.unsubscribe = null
          state.ready = false
          if (unsubscribe !== null) {
            try { unsubscribe() } catch (_error) { /* the lease is already gone */ }
          }
          if (element !== null) element.remove()
          if (lease !== null) Promise.resolve(bridge.release(lease)).catch(() => {})
        },
      }
    }

    /**
     * Web frame: a plain iframe. DeepSeek serves `frame-ancestors 'none'`, so a
     * browser-hosted deployment may show an empty frame; the notice says so and
     * the external control always works.
     * @param container - element the frame is appended to.
     * @param report - status callback.
     * @returns the same operations the desktop frame exposes.
     */
    function createIframeFrame(container, report) {
      const state = { element: null, current: DEEPSEEK_HOME, failed: false }
      return {
        load(url) {
          if (state.element === null) {
            const element = document.createElement('iframe')
            element.className = css.view
            element.setAttribute('title', 'DeepSeek')
            container.append(element)
            state.element = element
          }
          // The frame navigates to the address as given, flag included; the
          // address remembered for a later reload drops it, so a reload asks
          // nothing a second time.
          state.current = withoutAutoSend(url)
          state.element.src = url
          report('ready')
        },
        reload() {
          if (state.element !== null) state.element.src = state.current
        },
        address() { return state.current },
        failed() { return state.failed },
        dispose() {
          if (state.element !== null) state.element.remove()
          state.element = null
        },
      }
    }

    /** Guide-card glyph: a conversation bubble beside a narrow side column. */
    function GuideIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 1.4, y: 4.4, width: 7.4, height: 5.6, rx: 1.7, stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', { d: 'M3.7 10 V11.6 L5.4 10', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('rect', { x: 10.4, y: 2.9, width: 4.2, height: 9.4, rx: 1.2, stroke: 'currentColor', strokeWidth: 1.1, opacity: 0.55 }),
        h('rect', { x: 11.5, y: 4.6, width: 2, height: 2, rx: 0.6, fill: 'currentColor' }))
    }

    /** The right-Sidebar page: DeepSeek's own site, driven independently of this conversation. */
    function SideChatPanel(props) {
      const { useTabInfo, t } = props
      const { tab } = useTabInfo()
      const navigation = tab.navigation
      const params = navigation.params
      const prompt = params !== null && typeof params === 'object' && typeof params.prompt === 'string'
        ? params.prompt
        : ''
      // Whether this question is submitted is decided when it is asked, not by
      // the switch's current position: flipping the switch must never reload the
      // page and send the same text a second time.
      const asked = params !== null && typeof params === 'object' && params.send === true
      const plan = planAddress(prompt, asked)
      const target = plan.url
      const revision = navigation.revision
      const autoSend = useAutoSend()
      const stageRef = React.useRef(null)
      const frameRef = React.useRef(null)
      /** Address this frame was last told to show; `null` before the first load. */
      const loadedRef = React.useRef(null)
      const [phase, setPhase] = React.useState('starting')
      const [detail, setDetail] = React.useState('')
      const [desktop, setDesktop] = React.useState(() => desktopBridge() !== undefined)

      const report = React.useCallback((next, message) => {
        setPhase(next)
        setDetail(typeof message === 'string' ? message : '')
      }, [])

      React.useEffect(() => {
        const container = stageRef.current
        if (container === null) return undefined
        const bridge = desktopBridge()
        setDesktop(bridge !== undefined)
        const frame = bridge !== undefined
          ? createDesktopFrame(bridge, container, report)
          : createIframeFrame(container, report)
        frameRef.current = frame
        return () => {
          frameRef.current = null
          loadedRef.current = null
          frame.dispose()
        }
      }, [report])

      // Declared after the frame effect, so it runs after it in the same commit.
      // The first run loads the page. A later navigation of this tab loads only a
      // genuinely different address, so repeating a selection never reloads the
      // page and never discards what the user has typed or is waiting for there.
      // A question that submits is the exception: asking again is a new request,
      // even for the same text, so that one always reloads. A failed load stays
      // retryable too: the same address loads again rather than being skipped.
      const resend = asked && plan.submits
      React.useEffect(() => {
        const frame = frameRef.current
        if (frame === null) return
        if (!resend && loadedRef.current === target && !frame.failed()) return
        loadedRef.current = target
        frame.load(target)
      }, [target, revision, resend])

      const openExternal = () => {
        const frame = frameRef.current
        const address = frame === null ? DEEPSEEK_HOME : frame.address() || DEEPSEEK_HOME
        // A browser that blocks the popup returns null; the address is still
        // printed so the question is not silently lost.
        const opened = window.open(address, '_blank', 'noopener,noreferrer')
        if (opened === null) console.error('DeepSeek side chat could not open a browser window; address:', address)
      }

      // Whether the page will really submit is the page's business, so the panel
      // only claims what it did: it loaded the address that asks for a submit.
      const hint = phase === 'loading' ? t('sidechat.loading')
        : phase === 'failed' ? t('sidechat.failed')
          : asked && plan.tooLong ? t('sidechat.hint.tooLong')
            : asked && plan.submits ? t('sidechat.hint.sent')
              : desktop ? t('sidechat.hint.desktop') : t('sidechat.hint.web')

      return h('div', { className: css.root },
        h('div', { className: css.toolbar },
          h('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': autoSend,
            'aria-describedby': 'dsh-sidechat-autosend-help',
            className: css.switch,
            title: t('sidechat.autosend.hint'),
            onClick: () => { autoSendPreference.set(!autoSend) },
          },
          h('span', { className: css.knob, 'aria-hidden': true }),
          t('sidechat.autosend')),
          h('span', { id: 'dsh-sidechat-autosend-help', hidden: true }, t('sidechat.autosend.hint')),
          h('button', {
            type: 'button',
            className: css.tool,
            title: t('sidechat.reload'),
            onClick: () => { const frame = frameRef.current; if (frame !== null) frame.reload() },
          }, t('sidechat.reload')),
          h('button', {
            type: 'button',
            className: css.tool,
            title: t('sidechat.external'),
            onClick: openExternal,
          }, t('sidechat.external')),
          h('span', { className: css.hint }, hint)),
        h('div', { className: css.stage, ref: stageRef }),
        detail !== '' && h('p', { className: css.failure, role: 'status' }, detail),
        desktop ? null : h('p', { className: css.notice }, t('sidechat.notice.web')))
    }

    const zh = {
      'sidechat.quote': '引用文本',
      'sidechat.ask': '侧边提问',
      'sidechat.ask.sending': '侧边直接提问',
      'sidechat.tab': 'DeepSeek 侧边提问',
      'sidechat.guide.title': 'DeepSeek 侧边提问',
      'sidechat.guide.description': '在右侧栏里直接问 DeepSeek 网页版，不打断当前对话。',
      'sidechat.reload': '重新载入',
      'sidechat.external': '在浏览器打开',
      'sidechat.loading': '载入中…',
      'sidechat.failed': '载入失败',
      'sidechat.hint.desktop': '隔离内嵌浏览器，左侧对话不受影响',
      'sidechat.hint.web': '在这里提问，不影响左侧对话',
      'sidechat.hint.sent': '已直接发送，无需点发送键',
      'sidechat.hint.tooLong': '超过自动发送上限，已填入输入框，请手动发送',
      'sidechat.autosend': '自动发送',
      'sidechat.autosend.hint': '开启后，选中文本会直接在右侧提问发送，不用再点发送键',
      'sidechat.notice.web': '浏览器版可能禁止内嵌 DeepSeek；若上方空白，请点「在浏览器打开」。',
    }

    const en = {
      'sidechat.quote': 'Quote text',
      'sidechat.ask': 'Ask in sidebar',
      'sidechat.ask.sending': 'Ask now in sidebar',
      'sidechat.tab': 'DeepSeek side chat',
      'sidechat.guide.title': 'DeepSeek side chat',
      'sidechat.guide.description': 'Ask the DeepSeek web app in the right Sidebar without interrupting this conversation.',
      'sidechat.reload': 'Reload',
      'sidechat.external': 'Open in browser',
      'sidechat.loading': 'Loading…',
      'sidechat.failed': 'Load failed',
      'sidechat.hint.desktop': 'An isolated embedded browser; this conversation is untouched',
      'sidechat.hint.web': 'Ask here without touching the conversation',
      'sidechat.hint.sent': 'Sent directly, no send button needed',
      'sidechat.hint.tooLong': 'Past the auto-send limit; the text waits in the input box',
      'sidechat.autosend': 'Auto-send',
      'sidechat.autosend.hint': 'When on, a selection is sent in the side panel without pressing its send button',
      'sidechat.notice.web': 'A browser deployment may refuse to embed DeepSeek; if this area stays blank, use Open in browser.',
    }

    const ja = {
      'sidechat.quote': 'テキストを引用',
      'sidechat.ask': 'サイドバーで質問',
      'sidechat.ask.sending': 'サイドバーで今すぐ質問',
      'sidechat.tab': 'DeepSeek サイドチャット',
      'sidechat.guide.title': 'DeepSeek サイドチャット',
      'sidechat.guide.description': '会話を中断せず、右サイドバーで DeepSeek Web に質問します。',
      'sidechat.reload': '再読み込み',
      'sidechat.external': 'ブラウザで開く',
      'sidechat.loading': '読み込み中…',
      'sidechat.failed': '読み込みに失敗しました',
      'sidechat.hint.desktop': '隔離された埋め込みブラウザ。会話は影響を受けません',
      'sidechat.hint.web': 'ここで質問しても会話は変わりません',
      'sidechat.hint.sent': 'そのまま送信しました。送信ボタンは不要です',
      'sidechat.hint.tooLong': '自動送信の上限を超えたため、入力欄に入れました。手動で送信してください',
      'sidechat.autosend': '自動送信',
      'sidechat.autosend.hint': 'オンにすると、選択したテキストをサイドバーでそのまま送信します',
      'sidechat.notice.web': 'ブラウザ版では DeepSeek の埋め込みが拒否される場合があります。空白なら「ブラウザで開く」を使ってください。',
    }

    const es = {
      'sidechat.quote': 'Citar texto',
      'sidechat.ask': 'Preguntar al margen',
      'sidechat.ask.sending': 'Preguntar ahora al margen',
      'sidechat.tab': 'Chat lateral de DeepSeek',
      'sidechat.guide.title': 'Chat lateral de DeepSeek',
      'sidechat.guide.description': 'Pregunta a DeepSeek web en la barra lateral sin interrumpir esta conversación.',
      'sidechat.reload': 'Recargar',
      'sidechat.external': 'Abrir en el navegador',
      'sidechat.loading': 'Cargando…',
      'sidechat.failed': 'Error de carga',
      'sidechat.hint.desktop': 'Navegador integrado aislado; la conversación no se toca',
      'sidechat.hint.web': 'Pregunta aquí sin tocar la conversación',
      'sidechat.hint.sent': 'Enviado directamente, sin pulsar el botón de enviar',
      'sidechat.hint.tooLong': 'Supera el límite de envío automático; el texto espera en el cuadro de entrada',
      'sidechat.autosend': 'Envío automático',
      'sidechat.autosend.hint': 'Activado, el texto seleccionado se envía en el panel lateral sin pulsar su botón de enviar',
      'sidechat.notice.web': 'Una versión de navegador puede rechazar la inclusión de DeepSeek; si queda vacío, usa Abrir en el navegador.',
    }

    const fr = {
      'sidechat.quote': 'Citer le texte',
      'sidechat.ask': 'Demander à côté',
      'sidechat.ask.sending': 'Demander tout de suite à côté',
      'sidechat.tab': 'Chat latéral DeepSeek',
      'sidechat.guide.title': 'Chat latéral DeepSeek',
      'sidechat.guide.description': 'Interrogez DeepSeek web dans la barre latérale sans interrompre cette conversation.',
      'sidechat.reload': 'Recharger',
      'sidechat.external': 'Ouvrir dans le navigateur',
      'sidechat.loading': 'Chargement…',
      'sidechat.failed': 'Échec du chargement',
      'sidechat.hint.desktop': 'Navigateur intégré isolé ; la conversation reste intacte',
      'sidechat.hint.web': 'Posez la question ici sans toucher à la conversation',
      'sidechat.hint.sent': 'Envoyé directement, sans appuyer sur le bouton d’envoi',
      'sidechat.hint.tooLong': 'Au-delà de la limite d’envoi automatique ; le texte attend dans la zone de saisie',
      'sidechat.autosend': 'Envoi auto',
      'sidechat.autosend.hint': 'Activé, le texte sélectionné est envoyé dans le panneau latéral sans appuyer sur son bouton d’envoi',
      'sidechat.notice.web': 'Une version navigateur peut refuser l’intégration de DeepSeek ; si la zone reste vide, utilisez Ouvrir dans le navigateur.',
    }

    const de = {
      'sidechat.quote': 'Text zitieren',
      'sidechat.ask': 'Seitlich fragen',
      'sidechat.ask.sending': 'Jetzt seitlich fragen',
      'sidechat.tab': 'DeepSeek-Seitenchat',
      'sidechat.guide.title': 'DeepSeek-Seitenchat',
      'sidechat.guide.description': 'Frage DeepSeek Web in der rechten Spalte, ohne dieses Gespräch zu unterbrechen.',
      'sidechat.reload': 'Neu laden',
      'sidechat.external': 'Im Browser öffnen',
      'sidechat.loading': 'Wird geladen…',
      'sidechat.failed': 'Laden fehlgeschlagen',
      'sidechat.hint.desktop': 'Isolierter eingebetteter Browser; das Gespräch bleibt unberührt',
      'sidechat.hint.web': 'Hier fragen, ohne das Gespräch zu verändern',
      'sidechat.hint.sent': 'Direkt gesendet, ohne Senden-Schaltfläche',
      'sidechat.hint.tooLong': 'Über der Grenze für automatisches Senden; der Text wartet im Eingabefeld',
      'sidechat.autosend': 'Auto-Senden',
      'sidechat.autosend.hint': 'Aktiviert wird die Auswahl im Seitenbereich ohne Senden-Schaltfläche abgeschickt',
      'sidechat.notice.web': 'Eine Browser-Version kann das Einbetten von DeepSeek ablehnen; bleibt der Bereich leer, nutze Im Browser öffnen.',
    }

    const ru = {
      'sidechat.quote': 'Цитировать текст',
      'sidechat.ask': 'Спросить сбоку',
      'sidechat.ask.sending': 'Спросить сейчас сбоку',
      'sidechat.tab': 'Боковой чат DeepSeek',
      'sidechat.guide.title': 'Боковой чат DeepSeek',
      'sidechat.guide.description': 'Задавайте вопросы DeepSeek в правой колонке, не прерывая этот диалог.',
      'sidechat.reload': 'Перезагрузить',
      'sidechat.external': 'Открыть в браузере',
      'sidechat.loading': 'Загрузка…',
      'sidechat.failed': 'Не удалось загрузить',
      'sidechat.hint.desktop': 'Изолированный встроенный браузер; диалог не затрагивается',
      'sidechat.hint.web': 'Спрашивайте здесь, не меняя диалог',
      'sidechat.hint.sent': 'Отправлено сразу, без кнопки отправки',
      'sidechat.hint.tooLong': 'Больше предела автоотправки; текст ждёт в поле ввода',
      'sidechat.autosend': 'Автоотправка',
      'sidechat.autosend.hint': 'Когда включено, выделенный текст уходит в боковой панели без нажатия кнопки отправки',
      'sidechat.notice.web': 'Веб-версия может запретить встраивание DeepSeek; если область пуста, используйте «Открыть в браузере».',
    }

    const pt = {
      'sidechat.quote': 'Citar texto',
      'sidechat.ask': 'Perguntar ao lado',
      'sidechat.ask.sending': 'Perguntar agora ao lado',
      'sidechat.tab': 'Chat lateral do DeepSeek',
      'sidechat.guide.title': 'Chat lateral do DeepSeek',
      'sidechat.guide.description': 'Pergunte ao DeepSeek web na coluna lateral sem interromper esta conversa.',
      'sidechat.reload': 'Recarregar',
      'sidechat.external': 'Abrir no navegador',
      'sidechat.loading': 'Carregando…',
      'sidechat.failed': 'Falha ao carregar',
      'sidechat.hint.desktop': 'Navegador integrado isolado; a conversa não é afetada',
      'sidechat.hint.web': 'Pergunte aqui sem alterar a conversa',
      'sidechat.hint.sent': 'Enviado diretamente, sem o botão de enviar',
      'sidechat.hint.tooLong': 'Acima do limite de envio automático; o texto espera na caixa de entrada',
      'sidechat.autosend': 'Envio automático',
      'sidechat.autosend.hint': 'Ativado, o texto selecionado é enviado no painel lateral sem premir o botão de enviar',
      'sidechat.notice.web': 'Uma versão de navegador pode recusar a incorporação do DeepSeek; se a área ficar vazia, use Abrir no navegador.',
    }

    return {
      name: 'deepseek-sidechat',
      inject: ['slots', 'locale', 'sessions', 'uiConversation', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)

        ctx.effect(() => {
          if (typeof document === 'undefined') return () => {}
          const tagId = 'dsh-plugin-deepseek-sidechat/sidechat.css'
          if (document.querySelector('style[data-plugin-css=' + JSON.stringify(tagId) + ']') !== null) return () => {}
          const tag = document.createElement('style')
          tag.dataset.plugin = 'dsh-plugin-deepseek-sidechat'
          tag.dataset.pluginCss = tagId
          tag.textContent = stylesheet
          document.head.appendChild(tag)
          return () => { tag.remove() }
        }, 'sidechat: stylesheet')

        ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), 'sidechat: dictionaries')
        ctx.effect(watchAutoSend, 'sidechat: auto-send follow')

        const openSideChat = (prompt) => {
          // The switch is read once, here, and travels with the question: the
          // panel never re-decides it, so flipping the switch cannot resend.
          const send = autoSendPreference.getSnapshot()
          try {
            ctx.sidebarRight.openTab(KIND, { params: { prompt, send } })
            return
          } catch (error) {
            // Nothing on screen owns a right Sidebar (a global panel, or no
            // Session selected). The selection is already released, so fall back
            // to the page itself rather than doing nothing at all.
            console.error('DeepSeek side chat could not open its panel', error)
          }
          const plan = planAddress(prompt, send)
          const opened = window.open(plan.url, '_blank', 'noopener,noreferrer')
          // A blocked popup is the one case where the question really is lost, so
          // it is reported rather than swallowed.
          if (opened === null) console.error('DeepSeek side chat was blocked from opening a browser window; address:', plan.url)
          else if (send && !plan.submits) console.warn('DeepSeek side chat prefilled a browser window instead of sending: the text is past the auto-send limit')
        }

        // A page type: the panel is opened by kind, and every open names the
        // same address, so a second question re-navigates the existing tab
        // instead of stacking another one. The body stays mounted through tab and
        // Session changes, so the page keeps its own conversation and sign-in
        // instead of reloading each time the column is visited.
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: TYPE_ID,
          kind: KIND,
          priority: 'extension',
          keepMounted: true,
          title: () => t('sidechat.tab'),
          guide: [{
            id: 'open',
            order: 40,
            title: () => t('sidechat.guide.title'),
            description: () => t('sidechat.guide.description'),
            icon: GuideIcon,
          }],
        }), 'sidechat: tab type')

        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TYPE_ID,
          locale: NS,
        }, SideChatPanel)), 'sidechat: panel body')

        // One popover per selection. The `quote` cell carries both actions so the
        // shipped pill and the new one sit in a single row; the plugin's own cell
        // covers a composition where the quote action is not installed. A keyed
        // cell renders its lowest priority entry, so CELL_PRIORITY wins there.
        const SelectionActions = createSelectionActions(openSideChat)
        ctx.effect(() => ctx.slots.inject('conversation.chat.text-interaction', () => [
          ctx.slots.register({
            name: 'conversation.chat.text-interaction', key: 'quote', priority: CELL_PRIORITY, locale: NS,
          }, SelectionActions),
          ctx.slots.register({
            name: 'conversation.chat.text-interaction', key: INTERACTION_ID, priority: 0, locale: NS,
          }, SelectionActions),
        ]), 'sidechat: selection actions')

        ctx.effect(() => ctx.uiConversation.interactions.register({
          id: INTERACTION_ID,
          onInteraction(request) {
            if (request.trigger !== 'selection' || request.readText() === null) return
            const binding = ctx.sessions.binding(request.sessionId)
            if (binding === undefined) return
            const session = binding.session.getSnapshot()
            if (session.removed || (session.subagent !== null
              && session.subagent.address.mode !== 'continuable')) return
            request.open()
          },
        }), 'sidechat: selection interaction')
      },
    }
  },
})
