window.__ModuleLoader__.load({id:"dsh-session-context-cap",factory(require){const module={exports:{}};
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(client_exports);
var import_react = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");
var NS = "session-context-cap";
var API_PATH = "/api/dsh-session-context-cap";
var PANE_KEY = "session-context-cap";
var CHANGE_EVENT = "dsh-session-context-cap:changed";
var zh = {
  "row.label": "\u4E0A\u4E0B\u6587\u4E0A\u9650",
  "row.follow": "\u8DDF\u968F\u6A21\u578B",
  "row.unavailable": "\u4E0D\u53EF\u7528",
  "row.title": "\u4EC5\u5BF9\u5F53\u524D\u4F1A\u8BDD\u751F\u6548\uFF0C\u70B9\u51FB\u8C03\u6574\u4E0A\u4E0B\u6587\u4E0A\u9650",
  "pane.title": "\u4E0A\u4E0B\u6587\u4E0A\u9650",
  "pane.rangeHint": "\u53EF\u8C03\u8303\u56F4 {min} \u2013 {max}\uFF0C\u6BCF\u6B21 {step}",
  "pane.threshold": "\u8FBE\u5230 {threshold}\uFF08\u4E0A\u9650\u7684 {ratio}%\uFF09\u65F6\u81EA\u52A8\u538B\u7F29",
  "pane.usage": "\u5F53\u524D\u5DF2\u7528\u7EA6 {used} / {window}\uFF08{percent}%\uFF09",
  "pane.usageUnknown": "\u5F53\u524D\u4F1A\u8BDD\u5C1A\u65E0\u7528\u91CF\u8BB0\u5F55",
  "pane.reset": "\u6062\u590D\u9ED8\u8BA4\uFF08\u8DDF\u968F\u6A21\u578B\uFF09",
  "pane.decrease": "\u964D\u4F4E\u4E0A\u4E0B\u6587\u4E0A\u9650",
  "pane.increase": "\u63D0\u9AD8\u4E0A\u4E0B\u6587\u4E0A\u9650",
  "pane.onlySession": "\u4EC5\u5BF9\u5F53\u524D\u4F1A\u8BDD\u751F\u6548\uFF0C\u4E0D\u5F71\u54CD\u5176\u4ED6\u4F1A\u8BDD\u3002",
  "pane.saving": "\u4FDD\u5B58\u4E2D\u2026",
  "pane.saved": "\u5DF2\u4FDD\u5B58",
  "common.loading": "\u52A0\u8F7D\u4E2D\u2026",
  "common.retry": "\u91CD\u8BD5",
  "reason.no-model": "\u5C1A\u65E0\u53EF\u7528\u7684\u6A21\u578B\uFF0C\u8BF7\u5148\u9009\u62E9\u6A21\u578B\u3002",
  "reason.model-unavailable": "\u65E0\u6CD5\u8BFB\u53D6\u5F53\u524D\u6A21\u578B\u7684\u4FE1\u606F\u3002",
  "reason.no-context-window": "\u5F53\u524D\u6A21\u578B\u672A\u58F0\u660E\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF0C\u6682\u65F6\u65E0\u6CD5\u8BBE\u7F6E\u4E0A\u9650\u3002",
  "reason.auto-compaction-off": "\u81EA\u52A8\u538B\u7F29\u5DF2\u5173\u95ED\uFF0C\u4E0A\u4E0B\u6587\u4E0A\u9650\u4E0D\u4F1A\u89E6\u53D1\u538B\u7F29\u3002",
  "reason.window-too-small": "\u5F53\u524D\u6A21\u578B\u7684\u7A97\u53E3\u4E0D\u8DB3\u4EE5\u540C\u65F6\u9884\u7559\u8F93\u51FA\u548C\u538B\u7F29\u7A7A\u95F4\u3002",
  "reason.generic": "\u5F53\u524D\u65E0\u6CD5\u8BBE\u7F6E\u4E0A\u4E0B\u6587\u4E0A\u9650\u3002",
  "chip.percent": "{percent}%",
  "chip.tooltip": "\u672C\u4F1A\u8BDD\u4E0A\u9650 {window} \xB7 \u5DF2\u7528 {percent}% \xB7 \u70B9\u51FB\u67E5\u770B\u8BE6\u60C5",
  "error.generic": "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002"
};
var en = {
  "row.label": "Context limit",
  "row.follow": "Model default",
  "row.unavailable": "Unavailable",
  "row.title": "Applies to this session only. Click to adjust its context limit.",
  "pane.title": "Context limit",
  "pane.rangeHint": "Range {min} \u2013 {max}, step {step}",
  "pane.threshold": "Auto-compacts at {threshold} ({ratio}% of the limit)",
  "pane.usage": "Used ~{used} / {window} ({percent}%)",
  "pane.usageUnknown": "No usage recorded for this session yet",
  "pane.reset": "Reset to model default",
  "pane.decrease": "Decrease context limit",
  "pane.increase": "Increase context limit",
  "pane.onlySession": "Applies to this session only; other sessions are unaffected.",
  "pane.saving": "Saving\u2026",
  "pane.saved": "Saved",
  "common.loading": "Loading\u2026",
  "common.retry": "Retry",
  "reason.no-model": "No model is selected yet.",
  "reason.model-unavailable": "The current model could not be resolved.",
  "reason.no-context-window": "This model declares no context window, so a limit cannot be set.",
  "reason.auto-compaction-off": "Automatic compaction is off, so a context limit cannot take effect.",
  "reason.window-too-small": "This model window is too small for the reserved output and compaction headroom.",
  "reason.generic": "A context limit cannot be set right now.",
  "chip.percent": "{percent}%",
  "chip.tooltip": "Session limit {window} \xB7 {percent}% used \xB7 click for details",
  "error.generic": "Something went wrong. Try again."
};
var CSS = `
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
`;
function formatTokens(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "\u2014";
  if (value >= 1e6) {
    const millions = value / 1e6;
    return `${Number.isInteger(millions) ? millions : Math.round(millions * 100) / 100}M`;
  }
  if (value >= 1e3) {
    const thousands = value / 1e3;
    return `${Number.isInteger(thousands) ? thousands : Math.round(thousands * 10) / 10}K`;
  }
  return String(value);
}
async function request(action, payload, signal) {
  const response = await fetch(API_PATH, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
    signal
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw new Error(result?.error ?? `HTTP ${response.status}`);
  }
  return result;
}
function publish(state) {
  try {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { sessionId: state.sessionId, state } }));
  } catch {
  }
}
function useCapState(sessionId) {
  const [snapshot, setSnapshot] = (0, import_react.useState)({ state: null, error: null, loading: true });
  const requestSeq = (0, import_react.useRef)(0);
  const reload = (0, import_react.useCallback)((signal) => {
    if (typeof sessionId !== "string" || sessionId.length === 0) return;
    const seq = ++requestSeq.current;
    setSnapshot((previous) => ({ ...previous, loading: true }));
    request("read", { sessionId }, signal).then((state) => {
      if (seq !== requestSeq.current) return;
      setSnapshot({ state, error: null, loading: false });
    }).catch((error) => {
      if (seq !== requestSeq.current || error?.name === "AbortError") return;
      setSnapshot((previous) => ({ ...previous, error: error?.message ?? String(error), loading: false }));
    });
  }, [sessionId]);
  (0, import_react.useEffect)(() => {
    const controller = new AbortController();
    setSnapshot({ state: null, error: null, loading: true });
    reload(controller.signal);
    return () => {
      requestSeq.current += 1;
      controller.abort();
    };
  }, [reload]);
  (0, import_react.useEffect)(() => {
    const onChange = (event) => {
      const detail = event?.detail;
      if (detail?.sessionId !== sessionId || !detail.state) return;
      requestSeq.current += 1;
      setSnapshot({ state: detail.state, error: null, loading: false });
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, [sessionId]);
  return { ...snapshot, reload };
}
function reasonText(state, t) {
  const key = `reason.${state?.reason ?? "generic"}`;
  const text = t(key);
  return text === key ? t("reason.generic") : text;
}
function thresholdFor(windowTokens, state) {
  if (typeof windowTokens !== "number" || windowTokens <= 0) return null;
  const messageBudget = windowTokens - (state.reservedTokens ?? 0);
  const pressureBudget = messageBudget - (state.headroomTokens ?? 0);
  if (messageBudget <= 0 || pressureBudget <= 0) return null;
  const threshold = Math.floor(Math.min(windowTokens * state.ratio, pressureBudget));
  return threshold > 0 ? threshold : null;
}
function CapRow({ sessionId, locked, openPane, t }) {
  const { state, error } = useCapState(sessionId);
  let value;
  if (state) {
    if (state.supported && state.modelWindow !== null) {
      if (state.cap !== null && state.effectiveCap !== null && state.effectiveCap < state.modelWindow) {
        value = formatTokens(state.effectiveCap);
      } else {
        value = t("row.follow");
      }
    } else if (state.modelWindow !== null && state.cap !== null && state.effectiveCap !== null) {
      value = formatTokens(state.effectiveCap);
    } else {
      value = t("row.unavailable");
    }
  } else {
    value = error ? t("row.unavailable") : "\u2026";
  }
  return /* @__PURE__ */ import_react.default.createElement(
    "button",
    {
      type: "button",
      role: "menuitem",
      className: "dsh-scc-row",
      "data-model-menu-pane": PANE_KEY,
      title: t("row.title"),
      disabled: locked,
      onClick: () => openPane({ key: PANE_KEY, title: t("pane.title") })
    },
    /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-row-label" }, t("row.label")),
    /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-row-value" }, value),
    /* @__PURE__ */ import_react.default.createElement("svg", { className: "dsh-scc-row-chevron", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M4.5 2.5 8 6l-3.5 3.5", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", strokeLinejoin: "round" }))
  );
}
function CapPane({ sessionId, locked, t }) {
  const { state, error, loading, reload } = useCapState(sessionId);
  const [draft, setDraft] = (0, import_react.useState)(null);
  const [saving, setSaving] = (0, import_react.useState)(false);
  const [saveError, setSaveError] = (0, import_react.useState)(null);
  const stateRef = (0, import_react.useRef)(state);
  const lockedRef = (0, import_react.useRef)(locked);
  const timerRef = (0, import_react.useRef)(null);
  const pendingRef = (0, import_react.useRef)(void 0);
  const writingRef = (0, import_react.useRef)(false);
  stateRef.current = state;
  lockedRef.current = locked;
  (0, import_react.useEffect)(() => () => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);
  (0, import_react.useEffect)(() => {
    setDraft(null);
    setSaveError(null);
  }, [sessionId]);
  const flushQueue = (0, import_react.useCallback)(() => {
    if (writingRef.current) return;
    writingRef.current = true;
    (async () => {
      try {
        while (pendingRef.current !== void 0) {
          const target = pendingRef.current;
          pendingRef.current = void 0;
          setSaving(true);
          try {
            const next = await request("set", { sessionId, contextWindow: target });
            if (stateRef.current?.sessionId !== sessionId) return;
            setSaveError(null);
            publish(next);
            if (pendingRef.current === void 0) setDraft(null);
          } catch (writeError) {
            setSaveError(writeError?.message ?? t("error.generic"));
            setDraft(null);
            pendingRef.current = void 0;
          }
        }
      } finally {
        writingRef.current = false;
        setSaving(false);
      }
    })();
  }, [sessionId, t]);
  const commit = (0, import_react.useCallback)((rawValue) => {
    const current = stateRef.current;
    if (!current || !current.supported || !current.model || lockedRef.current) return;
    const target = rawValue >= current.maxWindow ? null : rawValue;
    const storedEffective = current.cap === null || current.cap >= current.maxWindow ? null : current.cap;
    if (target === storedEffective && pendingRef.current === void 0) {
      setDraft(null);
      return;
    }
    if (pendingRef.current === target) return;
    pendingRef.current = target;
    flushQueue();
  }, [flushQueue]);
  const scheduleCommit = (0, import_react.useCallback)((value) => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      commit(value);
    }, 450);
  }, [commit]);
  const flushNow = (0, import_react.useCallback)((value) => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    commit(value);
  }, [commit]);
  if (!state) {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-pane" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-head" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-title" }, t("pane.title")), loading ? /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-spinner", "aria-hidden": "true" }) : null), error ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-error", role: "alert" }, t("error.generic"), " ", error, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "dsh-scc-reset", style: { marginTop: 8 }, onClick: () => reload() }, t("common.retry"))) : /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-meta" }, t("common.loading")));
  }
  const supported = state.supported && state.model && state.minWindow !== null && state.maxWindow !== null;
  const alignedMin = supported ? Math.min(state.maxWindow, Math.ceil(state.minWindow / state.step) * state.step) : 0;
  const sliderMin = alignedMin;
  const sliderMax = state.maxWindow ?? 0;
  const savedSliderValue = state.cap === null || state.cap >= sliderMax ? sliderMax : Math.max(sliderMin, Math.min(sliderMax, state.cap));
  const shownValue = draft !== null ? draft : savedSliderValue;
  const following = draft === null ? state.cap === null || state.cap >= state.maxWindow : draft >= state.maxWindow;
  const progress = sliderMax > sliderMin ? Math.max(0, Math.min(100, (shownValue - sliderMin) / (sliderMax - sliderMin) * 100)) : 100;
  const busy = saving || locked || !supported;
  const previewCap = draft !== null ? Math.min(draft, sliderMax) : state.effectiveCap ?? state.modelWindow;
  const previewWindow = following ? sliderMax : draft !== null ? previewCap : state.effectiveWindow ?? sliderMax;
  const previewThreshold = draft !== null ? thresholdFor(previewWindow, state) : state.threshold;
  const previewPercent = previewWindow > 0 ? Math.min(100, Math.round(state.usage / previewWindow * 100)) : state.percent ?? 0;
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-pane" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-head" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-title" }, t("pane.title")), /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-value" }, saving ? /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-spinner", "aria-label": t("pane.saving") }) : null, following ? /* @__PURE__ */ import_react.default.createElement("span", { className: "dsh-scc-value-follow" }, t("row.follow"), " ", formatTokens(state.modelWindow)) : formatTokens(previewCap))), !supported ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-meta", role: "status" }, reasonText(state, t)) : /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-range-row" }, /* @__PURE__ */ import_react.default.createElement(
    "button",
    {
      type: "button",
      className: "dsh-scc-step",
      "aria-label": t("pane.decrease"),
      disabled: busy || shownValue <= sliderMin,
      onClick: () => flushNow(Math.max(sliderMin, shownValue - state.step))
    },
    "\u2212"
  ), /* @__PURE__ */ import_react.default.createElement(
    "input",
    {
      className: "dsh-scc-range",
      type: "range",
      min: sliderMin,
      max: sliderMax,
      step: state.step,
      value: shownValue,
      disabled: locked || !supported,
      "aria-label": t("pane.title"),
      "aria-valuetext": following ? t("row.follow") : formatTokens(shownValue),
      style: { "--dsh-scc-progress": `${progress}%` },
      onChange: (event) => {
        const value = Number(event.currentTarget.value);
        setDraft(value);
        scheduleCommit(value);
      },
      onPointerUp: (event) => flushNow(Number(event.currentTarget.value)),
      onKeyUp: (event) => {
        if (/^(Arrow|Home|End|Page)/.test(event.key)) flushNow(Number(event.currentTarget.value));
      }
    }
  ), /* @__PURE__ */ import_react.default.createElement(
    "button",
    {
      type: "button",
      className: "dsh-scc-step",
      "aria-label": t("pane.increase"),
      disabled: busy || shownValue >= sliderMax,
      onClick: () => flushNow(Math.min(sliderMax, shownValue + state.step))
    },
    "+"
  )), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-meta" }, t("pane.rangeHint", {
    min: formatTokens(sliderMin),
    max: formatTokens(sliderMax),
    step: formatTokens(state.step)
  })), previewThreshold !== null ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-meta" }, t("pane.threshold", {
    threshold: formatTokens(previewThreshold),
    ratio: Math.round(state.ratio * 100)
  })) : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-meta" }, state.usage > 0 ? t("pane.usage", {
    used: formatTokens(state.usage),
    window: formatTokens(previewWindow),
    percent: previewPercent
  }) : t("pane.usageUnknown")), /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-meta" }, t("pane.onlySession"))), saveError !== null ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-error", role: "alert" }, saveError) : null, error !== null && state !== null ? /* @__PURE__ */ import_react.default.createElement("div", { className: "dsh-scc-error", role: "alert" }, error) : null, state.cap !== null || !supported ? /* @__PURE__ */ import_react.default.createElement(
    "button",
    {
      type: "button",
      className: "dsh-scc-reset",
      disabled: state.cap === null || locked || saving,
      onClick: () => flushNow(null)
    },
    t("pane.reset")
  ) : null);
}
function CapIcon({ size = 14 }) {
  return /* @__PURE__ */ import_react.default.createElement(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.6",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      focusable: "false"
    },
    /* @__PURE__ */ import_react.default.createElement("path", { d: "M4.5 17a7.5 7.5 0 0 1 15 0" }),
    /* @__PURE__ */ import_react.default.createElement("path", { d: "M12 17l3.4-4.2" }),
    /* @__PURE__ */ import_react.default.createElement("circle", { cx: "12", cy: "17", r: "1.2", fill: "currentColor", stroke: "none" })
  );
}
function CapChip({ sessionId, useProjection, t }) {
  const { state } = useCapState(sessionId);
  const pressure = useProjection("contextPressure");
  const [open, setOpen] = (0, import_react.useState)(false);
  const [position, setPosition] = (0, import_react.useState)(null);
  const triggerRef = (0, import_react.useRef)(null);
  const panelRef = (0, import_react.useRef)(null);
  const instance = (0, import_react.useId)();
  const panelId = `dsh-scc-popover-${instance.replace(/:/g, "")}`;
  const hasCap = Boolean(state && state.supported && state.cap !== null && state.effectiveWindow !== null);
  const updatePosition = (0, import_react.useCallback)(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;
    const rect = trigger.getBoundingClientRect();
    const margin = Math.min(12, window.innerWidth / 2);
    const width = Math.max(0, Math.min(320, window.innerWidth - margin * 2));
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - margin));
    const above = Math.max(0, rect.top - margin - 8);
    const below = Math.max(0, window.innerHeight - rect.bottom - margin - 8);
    setPosition({
      left,
      width,
      maxHeight: Math.max(120, above >= below ? above : below),
      ...above >= below ? { bottom: Math.max(margin, window.innerHeight - rect.top + 8) } : { top: Math.min(window.innerHeight - margin, rect.bottom + 8) }
    });
  }, []);
  (0, import_react.useEffect)(() => {
    setOpen(false);
    setPosition(null);
  }, [sessionId]);
  (0, import_react.useEffect)(() => {
    if (!hasCap) setOpen(false);
  }, [hasCap]);
  (0, import_react.useEffect)(() => {
    if (!open) return void 0;
    updatePosition();
    const outside = (event) => {
      if (!triggerRef.current?.contains(event.target) && !panelRef.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus?.();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);
  (0, import_react.useEffect)(() => {
    if (open && position) panelRef.current?.focus?.({ preventScroll: true });
  }, [open, position]);
  if (!hasCap) return null;
  const used = pressure?.projectedTokens ?? pressure?.pressureTokens ?? state.usage;
  const percent = Math.max(0, Math.min(100, Math.round(used / state.effectiveWindow * 100)));
  const windowText = formatTokens(state.effectiveWindow);
  const label = t("chip.tooltip", { window: windowText, percent });
  const panel = open && position ? /* @__PURE__ */ import_react.default.createElement(
    "div",
    {
      ref: panelRef,
      id: panelId,
      className: "dsh-scc-popover",
      role: "dialog",
      "aria-label": t("pane.title"),
      tabIndex: -1,
      style: position
    },
    /* @__PURE__ */ import_react.default.createElement(CapPane, { sessionId, locked: false, t })
  ) : null;
  return /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement(
    "button",
    {
      ref: triggerRef,
      type: "button",
      className: "dsh-scc-chip",
      "aria-label": label,
      "aria-haspopup": "dialog",
      "aria-controls": open ? panelId : void 0,
      "aria-expanded": open,
      title: label,
      onClick: () => setOpen((value) => !value)
    },
    /* @__PURE__ */ import_react.default.createElement(CapIcon, null),
    /* @__PURE__ */ import_react.default.createElement("span", null, t("chip.percent", { percent }))
  ), panel !== null && typeof document !== "undefined" ? (0, import_react_dom.createPortal)(panel, document.body) : panel);
}
function ensureStyle() {
  if (document.getElementById("dsh-session-context-cap-style") !== null) return;
  const element = document.createElement("style");
  element.id = "dsh-session-context-cap-style";
  element.textContent = CSS;
  document.head.appendChild(element);
}
var inject = ["slots", "locale"];
function apply(ctx) {
  ensureStyle();
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "session-context-cap: dictionaries");
  ctx.slots.inject("conversation.input.model.options", () => ctx.slots.register({
    name: "conversation.input.model.options",
    id: "session-context-cap",
    locale: NS
  }, CapRow));
  ctx.slots.inject("conversation.input.model.pane", () => ctx.slots.register({
    name: "conversation.input.model.pane",
    key: PANE_KEY,
    locale: NS
  }, CapPane));
  ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
    name: "conversation.composer.dock",
    id: "session-context-cap-chip",
    locale: NS
  }, CapChip));
}

return module.exports;}});
