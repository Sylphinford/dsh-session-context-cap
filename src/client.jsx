/**
 * dsh-session-context-cap — browser half.
 *
 * Adds a "Context limit" row to the composer model menu (per session), a
 * detail pane with a slider / step buttons, and a compact dock indicator that
 * appears only while the current session carries its own limit.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const NS = 'session-context-cap'
const API_PATH = '/api/dsh-session-context-cap'
const PANE_KEY = 'session-context-cap'
const CHANGE_EVENT = 'dsh-session-context-cap:changed'

const zh = {
  'row.label': '上下文上限',
  'row.follow': '跟随模型',
  'row.unavailable': '不可用',
  'row.title': '仅对当前会话生效，点击调整上下文上限',
  'pane.title': '上下文上限',
  'pane.rangeHint': '可调范围 {min} – {max}，每次 {step}',
  'pane.threshold': '达到 {threshold}（上限的 {ratio}%）时自动压缩',
  'pane.usage': '当前已用约 {used} / {window}（{percent}%）',
  'pane.usageUnknown': '当前会话尚无用量记录',
  'pane.reset': '恢复默认（跟随模型）',
  'pane.decrease': '降低上下文上限',
  'pane.increase': '提高上下文上限',
  'pane.onlySession': '仅对当前会话生效，不影响其他会话。',
  'pane.saving': '保存中…',
  'pane.saved': '已保存',
  'common.loading': '加载中…',
  'common.retry': '重试',
  'reason.no-model': '尚无可用的模型，请先选择模型。',
  'reason.model-unavailable': '无法读取当前模型的信息。',
  'reason.no-context-window': '当前模型未声明上下文窗口，暂时无法设置上限。',
  'reason.auto-compaction-off': '自动压缩已关闭，上下文上限不会触发压缩。',
  'reason.window-too-small': '当前模型的窗口不足以同时预留输出和压缩空间。',
  'reason.generic': '当前无法设置上下文上限。',
  'chip.percent': '{percent}%',
  'chip.tooltip': '本会话上限 {window} · 已用 {percent}% · 点击查看详情',
  'error.generic': '操作失败，请重试。',
}

const en = {
  'row.label': 'Context limit',
  'row.follow': 'Model default',
  'row.unavailable': 'Unavailable',
  'row.title': 'Applies to this session only. Click to adjust its context limit.',
  'pane.title': 'Context limit',
  'pane.rangeHint': 'Range {min} – {max}, step {step}',
  'pane.threshold': 'Auto-compacts at {threshold} ({ratio}% of the limit)',
  'pane.usage': 'Used ~{used} / {window} ({percent}%)',
  'pane.usageUnknown': 'No usage recorded for this session yet',
  'pane.reset': 'Reset to model default',
  'pane.decrease': 'Decrease context limit',
  'pane.increase': 'Increase context limit',
  'pane.onlySession': 'Applies to this session only; other sessions are unaffected.',
  'pane.saving': 'Saving…',
  'pane.saved': 'Saved',
  'common.loading': 'Loading…',
  'common.retry': 'Retry',
  'reason.no-model': 'No model is selected yet.',
  'reason.model-unavailable': 'The current model could not be resolved.',
  'reason.no-context-window': 'This model declares no context window, so a limit cannot be set.',
  'reason.auto-compaction-off': 'Automatic compaction is off, so a context limit cannot take effect.',
  'reason.window-too-small': 'This model window is too small for the reserved output and compaction headroom.',
  'reason.generic': 'A context limit cannot be set right now.',
  'chip.percent': '{percent}%',
  'chip.tooltip': 'Session limit {window} · {percent}% used · click for details',
  'error.generic': 'Something went wrong. Try again.',
}

const CSS = `
.dsh-scc-row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 6px;
  width: auto;
  min-width: 100%;
  height: 34px;
  padding: 0 8px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  cursor: pointer;
  text-align: left;
  outline: none;
}
.dsh-scc-row:focus-visible { background: var(--dsw-alias-interactive-bg-hover); }
@media (hover: hover) { .dsh-scc-row:hover { background: var(--dsw-alias-interactive-bg-hover); } }
.dsh-scc-row:disabled { cursor: default; color: var(--dsw-alias-label-dimmed); }
.dsh-scc-row-label { flex: 0 0 auto; white-space: nowrap; }
.dsh-scc-row-value {
  flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  text-align: right; color: var(--dsw-alias-label-tertiary);
}
.dsh-scc-row-chevron { flex: 0 0 auto; width: 12px; height: 12px; color: var(--dsw-alias-label-tertiary); }
.dsh-scc-pane {
  display: flex; flex-direction: column; gap: 9px; padding: 8px 8px 10px;
  color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5;
}
.dsh-scc-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.dsh-scc-title { font-weight: 500; }
.dsh-scc-value {
  display: inline-flex; align-items: center; gap: 5px; min-width: 0;
  font-size: 14px; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap;
}
.dsh-scc-value-follow { color: var(--dsw-alias-label-secondary); font-size: 13px; }
.dsh-scc-meta { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
.dsh-scc-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
.dsh-scc-range-row {
  display: flex; align-items: center; height: 28px; overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px;
  background: var(--dsw-alias-bg-module-platform);
}
.dsh-scc-step {
  flex: none; width: 30px; height: 26px; display: inline-grid; place-items: center;
  border: none; background: transparent; color: inherit; font: inherit; font-size: 16px;
  line-height: 1; cursor: pointer; outline: none;
}
.dsh-scc-step:first-child { border-inline-end: 1px solid var(--dsw-alias-border-l1); }
.dsh-scc-step:last-child { border-inline-start: 1px solid var(--dsw-alias-border-l1); }
.dsh-scc-step:disabled { cursor: default; color: var(--dsw-alias-label-dimmed); }
.dsh-scc-step:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-scc-step:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.dsh-scc-range {
  position: relative; flex: 1 1 auto; min-width: 0; height: 26px; margin: 0; padding: 0 8px;
  border: 0; border-radius: 0; background: transparent; cursor: pointer;
  --dsh-scc-thumb-size: 14px; --dsh-scc-track-size: 5px;
}
.dsh-scc-range:disabled { cursor: default; opacity: 0.6; }
.dsh-scc-range:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
@media (forced-colors: none) {
  .dsh-scc-range {
    appearance: none; -webkit-appearance: none;
    --dsh-scc-fill: var(--dsw-alias-state-business-primary);
    --dsh-scc-rail: color-mix(in srgb, var(--dsw-alias-label-secondary) 45%, var(--dsw-alias-bg-layer-2));
    --dsh-scc-thumb-halo: var(--dsw-alias-bg-layer-2);
  }
  .dsh-scc-range:not(:disabled):hover { --dsh-scc-thumb-halo: var(--dsw-alias-state-business-tertiary); }
  .dsh-scc-range::-webkit-slider-runnable-track {
    height: var(--dsh-scc-track-size); border-radius: 3px;
    background: linear-gradient(to right, var(--dsh-scc-fill) 0, var(--dsh-scc-fill) var(--dsh-scc-progress), var(--dsh-scc-rail) var(--dsh-scc-progress), var(--dsh-scc-rail) 100%);
  }
  .dsh-scc-range::-webkit-slider-thumb {
    appearance: none; -webkit-appearance: none; box-sizing: border-box;
    width: var(--dsh-scc-thumb-size); height: var(--dsh-scc-thumb-size);
    margin-block-start: calc((var(--dsh-scc-track-size) - var(--dsh-scc-thumb-size)) / 2);
    border: 2px solid var(--dsh-scc-fill); border-radius: 50%;
    background: var(--dsw-alias-bg-layer-2); box-shadow: 0 0 0 2px var(--dsh-scc-thumb-halo);
  }
  .dsh-scc-range::-moz-range-track {
    height: var(--dsh-scc-track-size); border-radius: 3px;
    background: linear-gradient(to right, var(--dsh-scc-fill) 0, var(--dsh-scc-fill) var(--dsh-scc-progress), var(--dsh-scc-rail) var(--dsh-scc-progress), var(--dsh-scc-rail) 100%);
  }
  .dsh-scc-range::-moz-range-progress { background: transparent; }
  .dsh-scc-range::-moz-range-thumb {
    box-sizing: border-box; width: var(--dsh-scc-thumb-size); height: var(--dsh-scc-thumb-size);
    border: 2px solid var(--dsh-scc-fill); border-radius: 50%;
    background: var(--dsw-alias-bg-layer-2); box-shadow: 0 0 0 2px var(--dsh-scc-thumb-halo);
  }
}
.dsh-scc-reset {
  box-sizing: border-box; width: 100%; min-height: 30px; padding: 4px 8px;
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px;
  background: transparent; color: var(--dsw-alias-label-secondary);
  font-family: inherit; font-size: 12px; line-height: 1.4; cursor: pointer; outline: none;
}
.dsh-scc-reset:not(:disabled):hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-scc-reset:disabled { cursor: default; color: var(--dsw-alias-label-dimmed); }
.dsh-scc-reset:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.dsh-scc-spinner {
  display: inline-block; flex: none; width: 11px; height: 11px; border: 2px solid currentColor;
  border-inline-end-color: transparent; border-radius: 50%; animation: dsh-scc-spin 700ms linear infinite;
}
@keyframes dsh-scc-spin { to { transform: rotate(360deg); } }
.dsh-scc-chip {
  all: unset;
  box-sizing: border-box;
  display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 0 2px;
  color: var(--dsw-alias-label-tertiary);
  font-family: inherit; font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  font-weight: 400; font-variant-numeric: tabular-nums;
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  white-space: nowrap; cursor: pointer;
}
.dsh-scc-chip svg { display: block; flex: none; }
.dsh-scc-chip[aria-expanded='true'] { color: var(--dsw-alias-label-secondary); }
@media (hover: hover) {
  .dsh-scc-chip:hover { color: var(--dsw-alias-label-secondary); }
}
.dsh-scc-chip:focus-visible { color: var(--dsw-alias-label-primary); }
.dsh-scc-popover {
  position: fixed; z-index: 1100; margin: 0; overflow: auto; overscroll-behavior: contain;
  box-sizing: border-box; padding: 6px; border-radius: var(--dsw-radius-lg, 16px);
  background: var(--dsw-specific-menu); backdrop-filter: var(--dsw-menu-backdrop-filter);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
}
.dsh-scc-popover:focus { outline: none; }
`

function formatTokens(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  if (value >= 1000000) {
    const millions = value / 1000000
    return `${Number.isInteger(millions) ? millions : Math.round(millions * 100) / 100}M`
  }
  if (value >= 1000) {
    const thousands = value / 1000
    return `${Number.isInteger(thousands) ? thousands : Math.round(thousands * 10) / 10}K`
  }
  return String(value)
}

async function request(action, payload, signal) {
  const response = await fetch(API_PATH, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
    signal,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || result === null) {
    throw new Error(result?.error ?? `HTTP ${response.status}`)
  }
  return result
}

function publish(state) {
  try {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { sessionId: state.sessionId, state } }))
  } catch {
    /* window may be unavailable in tests */
  }
}

/** Read and subscribe to one session's cap state. */
function useCapState(sessionId) {
  const [snapshot, setSnapshot] = useState({ state: null, error: null, loading: true })
  const requestSeq = useRef(0)

  const reload = useCallback((signal) => {
    if (typeof sessionId !== 'string' || sessionId.length === 0) return
    const seq = ++requestSeq.current
    setSnapshot(previous => ({ ...previous, loading: true }))
    request('read', { sessionId }, signal).then((state) => {
      if (seq !== requestSeq.current) return
      setSnapshot({ state, error: null, loading: false })
    }).catch((error) => {
      if (seq !== requestSeq.current || error?.name === 'AbortError') return
      setSnapshot(previous => ({ ...previous, error: error?.message ?? String(error), loading: false }))
    })
  }, [sessionId])

  useEffect(() => {
    const controller = new AbortController()
    setSnapshot({ state: null, error: null, loading: true })
    reload(controller.signal)
    return () => {
      requestSeq.current += 1
      controller.abort()
    }
  }, [reload])

  useEffect(() => {
    const onChange = (event) => {
      const detail = event?.detail
      if (detail?.sessionId !== sessionId || !detail.state) return
      requestSeq.current += 1
      setSnapshot({ state: detail.state, error: null, loading: false })
    }
    window.addEventListener(CHANGE_EVENT, onChange)
    return () => window.removeEventListener(CHANGE_EVENT, onChange)
  }, [sessionId])

  return { ...snapshot, reload }
}

function reasonText(state, t) {
  const key = `reason.${state?.reason ?? 'generic'}`
  const text = t(key)
  return text === key ? t('reason.generic') : text
}

/** Mirror the host's pressure threshold for a draft value before it is saved. */
function thresholdFor(windowTokens, state) {
  if (typeof windowTokens !== 'number' || windowTokens <= 0) return null
  const messageBudget = windowTokens - (state.reservedTokens ?? 0)
  const pressureBudget = messageBudget - (state.headroomTokens ?? 0)
  if (messageBudget <= 0 || pressureBudget <= 0) return null
  const threshold = Math.floor(Math.min(windowTokens * state.ratio, pressureBudget))
  return threshold > 0 ? threshold : null
}

/** Root-menu row: label + current value, opens the detail pane. */
function CapRow({ sessionId, locked, openPane, t }) {
  const { state, error } = useCapState(sessionId)
  let value
  if (state) {
    if (state.supported && state.modelWindow !== null) {
      if (state.cap !== null && state.effectiveCap !== null && state.effectiveCap < state.modelWindow) {
        value = formatTokens(state.effectiveCap)
      } else {
        value = t('row.follow')
      }
    } else if (state.modelWindow !== null && state.cap !== null && state.effectiveCap !== null) {
      value = formatTokens(state.effectiveCap)
    } else {
      value = t('row.unavailable')
    }
  } else {
    value = error ? t('row.unavailable') : '…'
  }
  return (
    <button
      type="button"
      role="menuitem"
      className="dsh-scc-row"
      data-model-menu-pane={PANE_KEY}
      title={t('row.title')}
      disabled={locked}
      onClick={() => openPane({ key: PANE_KEY, title: t('pane.title') })}
    >
      <span className="dsh-scc-row-label">{t('row.label')}</span>
      <span className="dsh-scc-row-value">{value}</span>
      <svg className="dsh-scc-row-chevron" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M4.5 2.5 8 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

/** Detail pane: slider, step buttons, usage and threshold hint, reset. */
function CapPane({ sessionId, locked, t }) {
  const { state, error, loading, reload } = useCapState(sessionId)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const stateRef = useRef(state)
  const lockedRef = useRef(locked)
  const timerRef = useRef(null)
  const pendingRef = useRef(undefined)
  const writingRef = useRef(false)

  stateRef.current = state
  lockedRef.current = locked

  useEffect(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  // Clear an unsaved preview when the session or saved value changes.
  useEffect(() => {
    setDraft(null)
    setSaveError(null)
  }, [sessionId])

  const flushQueue = useCallback(() => {
    if (writingRef.current) return
    writingRef.current = true
    ;(async () => {
      try {
        while (pendingRef.current !== undefined) {
          const target = pendingRef.current
          pendingRef.current = undefined
          setSaving(true)
          try {
            const next = await request('set', { sessionId, contextWindow: target })
            if (stateRef.current?.sessionId !== sessionId) return
            setSaveError(null)
            publish(next)
            if (pendingRef.current === undefined) setDraft(null)
          } catch (writeError) {
            setSaveError(writeError?.message ?? t('error.generic'))
            setDraft(null)
            pendingRef.current = undefined
          }
        }
      } finally {
        writingRef.current = false
        setSaving(false)
      }
    })()
  }, [sessionId, t])

  const commit = useCallback((rawValue) => {
    const current = stateRef.current
    if (!current || !current.supported || !current.model || lockedRef.current) return
    const target = rawValue >= current.maxWindow ? null : rawValue
    const storedEffective = current.cap === null || current.cap >= current.maxWindow ? null : current.cap
    if (target === storedEffective && pendingRef.current === undefined) {
      setDraft(null)
      return
    }
    if (pendingRef.current === target) return
    pendingRef.current = target
    flushQueue()
  }, [flushQueue])

  const scheduleCommit = useCallback((value) => {
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      commit(value)
    }, 450)
  }, [commit])

  const flushNow = useCallback((value) => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    commit(value)
  }, [commit])

  if (!state) {
    return (
      <div className="dsh-scc-pane">
        <div className="dsh-scc-head">
          <span className="dsh-scc-title">{t('pane.title')}</span>
          {loading ? <span className="dsh-scc-spinner" aria-hidden="true" /> : null}
        </div>
        {error
          ? (
            <div className="dsh-scc-error" role="alert">
              {t('error.generic')}
              {' '}
              {error}
              <button type="button" className="dsh-scc-reset" style={{ marginTop: 8 }} onClick={() => reload()}>
                {t('common.retry')}
              </button>
            </div>
          )
          : <div className="dsh-scc-meta">{t('common.loading')}</div>}
      </div>
    )
  }

  const supported = state.supported && state.model && state.minWindow !== null && state.maxWindow !== null
  const alignedMin = supported
    ? Math.min(state.maxWindow, Math.ceil(state.minWindow / state.step) * state.step)
    : 0
  const sliderMin = alignedMin
  const sliderMax = state.maxWindow ?? 0
  const savedSliderValue = state.cap === null || state.cap >= sliderMax
    ? sliderMax
    : Math.max(sliderMin, Math.min(sliderMax, state.cap))
  const shownValue = draft !== null ? draft : savedSliderValue
  const following = draft === null
    ? (state.cap === null || state.cap >= state.maxWindow)
    : draft >= state.maxWindow
  const progress = sliderMax > sliderMin
    ? Math.max(0, Math.min(100, (shownValue - sliderMin) / (sliderMax - sliderMin) * 100))
    : 100
  const busy = saving || locked || !supported
  const previewCap = draft !== null ? Math.min(draft, sliderMax) : (state.effectiveCap ?? state.modelWindow)
  const previewWindow = following ? sliderMax : (draft !== null ? previewCap : (state.effectiveWindow ?? sliderMax))
  const previewThreshold = draft !== null ? thresholdFor(previewWindow, state) : state.threshold
  const previewPercent = previewWindow > 0
    ? Math.min(100, Math.round(state.usage / previewWindow * 100))
    : (state.percent ?? 0)

  return (
    <div className="dsh-scc-pane">
      <div className="dsh-scc-head">
        <span className="dsh-scc-title">{t('pane.title')}</span>
        <span className="dsh-scc-value">
          {saving ? <span className="dsh-scc-spinner" aria-label={t('pane.saving')} /> : null}
          {following
            ? <span className="dsh-scc-value-follow">{t('row.follow')} {formatTokens(state.modelWindow)}</span>
            : formatTokens(previewCap)}
        </span>
      </div>

      {!supported
        ? (
          <div className="dsh-scc-meta" role="status">
            {reasonText(state, t)}
          </div>
        )
        : (
          <>
            <div className="dsh-scc-range-row">
              <button
                type="button"
                className="dsh-scc-step"
                aria-label={t('pane.decrease')}
                disabled={busy || shownValue <= sliderMin}
                onClick={() => flushNow(Math.max(sliderMin, shownValue - state.step))}
              >
                −
              </button>
              <input
                className="dsh-scc-range"
                type="range"
                min={sliderMin}
                max={sliderMax}
                step={state.step}
                value={shownValue}
                disabled={locked || !supported}
                aria-label={t('pane.title')}
                aria-valuetext={following ? t('row.follow') : formatTokens(shownValue)}
                style={{ '--dsh-scc-progress': `${progress}%` }}
                onChange={(event) => {
                  const value = Number(event.currentTarget.value)
                  setDraft(value)
                  scheduleCommit(value)
                }}
                onPointerUp={(event) => flushNow(Number(event.currentTarget.value))}
                onKeyUp={(event) => {
                  if (/^(Arrow|Home|End|Page)/.test(event.key)) flushNow(Number(event.currentTarget.value))
                }}
              />
              <button
                type="button"
                className="dsh-scc-step"
                aria-label={t('pane.increase')}
                disabled={busy || shownValue >= sliderMax}
                onClick={() => flushNow(Math.min(sliderMax, shownValue + state.step))}
              >
                +
              </button>
            </div>
            <div className="dsh-scc-meta">
              {t('pane.rangeHint', {
                min: formatTokens(sliderMin),
                max: formatTokens(sliderMax),
                step: formatTokens(state.step),
              })}
            </div>
            {previewThreshold !== null
              ? (
                <div className="dsh-scc-meta">
                  {t('pane.threshold', {
                    threshold: formatTokens(previewThreshold),
                    ratio: Math.round(state.ratio * 100),
                  })}
                </div>
              )
              : null}
            <div className="dsh-scc-meta">
              {state.usage > 0
                ? t('pane.usage', {
                  used: formatTokens(state.usage),
                  window: formatTokens(previewWindow),
                  percent: previewPercent,
                })
                : t('pane.usageUnknown')}
            </div>
            <div className="dsh-scc-meta">{t('pane.onlySession')}</div>
          </>
        )}

      {saveError !== null ? <div className="dsh-scc-error" role="alert">{saveError}</div> : null}
      {error !== null && state !== null ? <div className="dsh-scc-error" role="alert">{error}</div> : null}
      {(state.cap !== null || !supported)
        ? (
          <button
            type="button"
            className="dsh-scc-reset"
            disabled={state.cap === null || locked || saving}
            onClick={() => flushNow(null)}
          >
            {t('pane.reset')}
          </button>
        )
        : null}
    </div>
  )
}

function CapIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M4.5 17a7.5 7.5 0 0 1 15 0" />
      <path d="M12 17l3.4-4.2" />
      <circle cx="12" cy="17" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

/**
 * Compact dock indicator: a gauge icon plus the usage percentage. Clicking it
 * opens the full detail pane (slider, threshold, usage, reset) in a popover.
 */
function CapChip({ sessionId, useProjection, t }) {
  const { state } = useCapState(sessionId)
  const pressure = useProjection('contextPressure')
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const instance = useId()
  const panelId = `dsh-scc-popover-${instance.replace(/:/g, '')}`
  const hasCap = Boolean(state && state.supported && state.cap !== null && state.effectiveWindow !== null)

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger || typeof window === 'undefined') return
    const rect = trigger.getBoundingClientRect()
    const margin = Math.min(12, window.innerWidth / 2)
    const width = Math.max(0, Math.min(320, window.innerWidth - margin * 2))
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - margin))
    const above = Math.max(0, rect.top - margin - 8)
    const below = Math.max(0, window.innerHeight - rect.bottom - margin - 8)
    setPosition({
      left,
      width,
      maxHeight: Math.max(120, above >= below ? above : below),
      ...(above >= below
        ? { bottom: Math.max(margin, window.innerHeight - rect.top + 8) }
        : { top: Math.min(window.innerHeight - margin, rect.bottom + 8) }),
    })
  }, [])

  useEffect(() => {
    setOpen(false)
    setPosition(null)
  }, [sessionId])

  useEffect(() => {
    if (!hasCap) setOpen(false)
  }, [hasCap])

  useEffect(() => {
    if (!open) return undefined
    updatePosition()
    const outside = (event) => {
      if (!triggerRef.current?.contains(event.target) && !panelRef.current?.contains(event.target)) setOpen(false)
    }
    const escape = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus?.()
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (open && position) panelRef.current?.focus?.({ preventScroll: true })
  }, [open, position])

  if (!hasCap) return null
  const used = pressure?.projectedTokens ?? pressure?.pressureTokens ?? state.usage
  const percent = Math.max(0, Math.min(100, Math.round(used / state.effectiveWindow * 100)))
  const windowText = formatTokens(state.effectiveWindow)
  const label = t('chip.tooltip', { window: windowText, percent })
  const panel = open && position
    ? (
      <div
        ref={panelRef}
        id={panelId}
        className="dsh-scc-popover"
        role="dialog"
        aria-label={t('pane.title')}
        tabIndex={-1}
        style={position}
      >
        <CapPane sessionId={sessionId} locked={false} t={t} />
      </div>
    )
    : null
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="dsh-scc-chip"
        aria-label={label}
        aria-haspopup="dialog"
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        title={label}
        onClick={() => setOpen(value => !value)}
      >
        <CapIcon />
        <span>{t('chip.percent', { percent })}</span>
      </button>
      {panel !== null && typeof document !== 'undefined' ? createPortal(panel, document.body) : panel}
    </>
  )
}

function ensureStyle() {
  if (document.getElementById('dsh-session-context-cap-style') !== null) return
  const element = document.createElement('style')
  element.id = 'dsh-session-context-cap-style'
  element.textContent = CSS
  document.head.appendChild(element)
}

export const inject = ['slots', 'locale']

export function apply(ctx) {
  ensureStyle()
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-context-cap: dictionaries')

  ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
    name: 'conversation.input.model.options',
    id: 'session-context-cap',
    locale: NS,
  }, CapRow))

  ctx.slots.inject('conversation.input.model.pane', () => ctx.slots.register({
    name: 'conversation.input.model.pane',
    key: PANE_KEY,
    locale: NS,
  }, CapPane))

  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: 'session-context-cap-chip',
    locale: NS,
  }, CapChip))
}
