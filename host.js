/**
 * dsh-session-context-cap — per-session context limit for DeepSeek Harness.
 *
 * Host half:
 * - persists one context limit per session in its own storage domain;
 * - serves a small JSON API used by the composer model-menu control;
 * - compacts a session early when its history reaches that session's limit,
 *   leaving every other session and the global model configuration untouched.
 *
 * Only the session that has a stored limit is affected. Sessions without a
 * stored limit keep the built-in compaction behaviour untouched.
 */

export const name = 'dsh-session-context-cap'

export const inject = ['connection', 'agents', 'agentPresets', 'llm', 'tokenMeter', 'storageDomain']

const API_PATH = '/api/dsh-session-context-cap'
const STEP = 1000
const DOMAIN_NAME = 'session_context_cap'

const FALLBACK_POLICY = {
  thresholdRatio: 0.8,
  headroomTokens: 65536,
  retainRatio: 0.16,
  compactionRetries: 1,
}

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function finiteOr(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/** Validate and normalize one stored cap record; also usable as a minimal schema. */
function parseRecord(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('session_context_cap: record must be an object')
  }
  const contextWindow = raw.contextWindow
  if (!Number.isInteger(contextWindow) || contextWindow <= 0) {
    throw new Error('session_context_cap: contextWindow must be a positive integer')
  }
  return { contextWindow }
}

const recordSchema = {
  parse: parseRecord,
  safeParse(raw) {
    try {
      return { success: true, data: parseRecord(raw) }
    } catch (error) {
      return { success: false, error }
    }
  },
}

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

/**
 * The compaction engine that serves one agent. In current DSH compositions
 * compaction lives inside each agent preset's isolated scope (not at the root),
 * so it is resolved through `agent.ctx`; the root lookup keeps plain or
 * non-isolated compositions working.
 */
function compactionFor(ctx, agent) {
  // Isolated agent-preset realm: the supported lookup for services such as
  // compaction that live inside the preset rather than at the root.
  try {
    const preset = optionalService(ctx, 'agentPresets')?.serviceFor?.(agent, 'compaction')
    if (preset !== undefined) return preset
  } catch {
    /* fall through to the agent-scoped lookup */
  }
  try {
    const scoped = agent?.ctx?.get?.('compaction')
    if (scoped !== undefined) return scoped
  } catch {
    /* fall through to the root lookup */
  }
  return optionalService(ctx, 'compaction')
}

/** Optional tool-result pruner paired with that compaction engine. */
function prunerFor(ctx, agent) {
  try {
    const preset = optionalService(ctx, 'agentPresets')?.serviceFor?.(agent, 'toolResultPruner')
    if (preset !== undefined) return preset
  } catch {
    /* fall through to the agent-scoped lookup */
  }
  try {
    const scoped = agent?.ctx?.get?.('toolResultPruner')
    if (scoped !== undefined) return scoped
  } catch {
    /* fall through to the root lookup */
  }
  return optionalService(ctx, 'toolResultPruner')
}

/** Read one optional service without tripping Cordis' undeclared-service guard. */
function optionalService(ctx, name) {
  try {
    return ctx.get?.(name)
  } catch {
    return undefined
  }
}

/**
 * Read the effective compaction policy for one model route from the mounted
 * compaction engine, falling back to the documented defaults when the engine
 * exposes no resolved config.
 */
function compactionPolicy(compaction, provider, model) {
  const config = compaction && compaction.config
  const baseRatio = finiteOr(config?.thresholdRatio, FALLBACK_POLICY.thresholdRatio)
  const baseHeadroom = finiteOr(config?.headroomTokens, FALLBACK_POLICY.headroomTokens)
  const baseRetries = finiteOr(config?.compactionRetries, FALLBACK_POLICY.compactionRetries)
  const globalRetain = config?.retainTokens !== undefined
    ? { retainTokens: config.retainTokens }
    : { retainRatio: finiteOr(config?.retainRatio, FALLBACK_POLICY.retainRatio) }
  const override = Array.isArray(config?.modelPolicies)
    ? config.modelPolicies.find(entry => entry && entry.provider === provider && entry.model === model)
    : undefined
  const retain = override === undefined
    ? globalRetain
    : override.retainTokens !== undefined
      ? { retainTokens: override.retainTokens }
      : override.retainRatio !== undefined
        ? { retainRatio: override.retainRatio }
        : globalRetain
  return {
    auto: config?.auto !== false,
    thresholdRatio: finiteOr(override?.thresholdRatio, baseRatio),
    headroomTokens: finiteOr(override?.headroomTokens, baseHeadroom),
    compactionRetries: finiteOr(override?.compactionRetries, baseRetries),
    ...retain,
  }
}

/**
 * Mirror compaction-basic's pressure budget for one context window.
 * @returns threshold/retention budgets, or null when the window cannot fit them.
 */
function computeSpec(policy, contextWindow, reserved) {
  if (!Number.isInteger(contextWindow) || contextWindow <= 0) return null
  if (!Number.isInteger(reserved) || reserved < 0) return null
  const messageBudget = contextWindow - reserved
  if (messageBudget <= 0) return null
  const pressureBudget = messageBudget - policy.headroomTokens
  if (pressureBudget <= 0) return null
  const thresholdTokens = Math.floor(Math.min(
    contextWindow * policy.thresholdRatio,
    pressureBudget,
  ))
  const retainTokens = policy.retainTokens !== undefined
    ? policy.retainTokens
    : Math.floor(messageBudget * policy.retainRatio)
  if (!Number.isInteger(retainTokens) || retainTokens < 0 || retainTokens >= thresholdTokens) return null
  return { thresholdTokens, retainTokens }
}

/** Smallest valid window for this policy and output reservation, or null. */
function minimumWindow(policy, reserved, maxWindow) {
  const start = Math.max(1, reserved + policy.headroomTokens + 1)
  if (start > maxWindow) return null
  if (computeSpec(policy, start, reserved) !== null) return start
  let low = start
  let high = maxWindow
  let answer = null
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    if (computeSpec(policy, mid, reserved) !== null) {
      answer = mid
      high = mid - 1
    } else {
      low = mid + 1
    }
  }
  return answer
}

function routeFrom(current, header, options) {
  for (const candidate of [current, header?.config, options]) {
    if (candidate
      && typeof candidate.provider === 'string' && candidate.provider.length > 0
      && typeof candidate.model === 'string' && candidate.model.length > 0) {
      return { provider: candidate.provider, model: candidate.model }
    }
  }
  return { provider: null, model: null }
}

/**
 * Output tokens the next request reserves, mirroring compaction-basic's
 * effective envelope for same-route and switch cases.
 */
function reservedFor(agent, header, info, route, modelSelection) {
  const fallback = info?.defaultMaxTokens ?? 0
  const selection = modelSelection && typeof modelSelection.provider === 'string'
    && typeof modelSelection.model === 'string'
    ? modelSelection
    : route
  if (header && header.config) {
    const same = header.config.provider === selection.provider && header.config.model === selection.model
    if (same) return header.config.maxTokens ?? fallback
    const carried = header.adapterDefaults?.maxTokens === true ? undefined : header.config.maxTokens
    return carried ?? fallback
  }
  return agent.options?.maxTokens ?? fallback
}

/**
 * The header a step will request under: the latest durable header, or the
 * switched destination header when the step's selection changes the route.
 */
function headerForStep(session, modelSelection) {
  const previous = session.requestHeader()
  if (!previous) return undefined
  const selection = modelSelection
  if (!selection
    || typeof selection.provider !== 'string' || typeof selection.model !== 'string') return previous
  if (previous.config.provider === selection.provider && previous.config.model === selection.model) {
    return previous
  }
  const config = {
    ...previous.config,
    provider: selection.provider,
    model: selection.model,
  }
  if (selection.reasoningEffort === undefined) delete config.reasoningEffort
  if (previous.adapterDefaults?.maxTokens === true) delete config.maxTokens
  const header = { ...previous, config }
  delete header.adapterDefaults
  return header
}

/** How one surface event changes the open tool-call count. */
function eventDelta(event) {
  if (!event) return 0
  if (event.type === 'assistant/message') {
    const content = event.data?.message?.content
    return Array.isArray(content)
      ? content.filter(block => block && block.type === 'tool-call').length
      : 0
  }
  if (event.type === 'tool/result') return -1
  return 0
}

/** Whether the cut immediately before a current surface sequence is tool-pairing balanced. */
function balancedBefore(session, targetSeq) {
  let open = 0
  for (const seq of session.surface.nodes) {
    if (seq === targetSeq) return open === 0
    const event = session.eventAt(seq)
    if (!event || event.seq !== seq) {
      throw new Error(`session-context-cap: surface seq ${seq} has no matching session event`)
    }
    open += eventDelta(event)
    if (open < 0) {
      throw new Error(`session-context-cap: tool/result at surface seq ${seq} has no matching tool-call`)
    }
  }
  throw new Error(`session-context-cap: surface seq ${targetSeq} is not on the current surface`)
}

/**
 * Select the oldest compactable span while retaining a recent tail and never
 * splitting an assistant tool-call/result pair (same selection rule as
 * compaction-basic).
 */
function selectCompactableRange(session, measurement, retainTokens) {
  const pricedNodes = measurement.nodes
  if (!Array.isArray(pricedNodes) || pricedNodes.length === 0) return null
  const surfaceNodes = session.surface.nodes
  if (surfaceNodes.length !== pricedNodes.length
    || surfaceNodes.some((seq, index) => seq !== pricedNodes[index]?.seq)) {
    throw new Error('session-context-cap: token-meter surface does not match the current session surface')
  }
  const headEvent = session.eventAt(surfaceNodes[0])
  const firstIdx = headEvent?.type === 'system/message' ? 1 : 0
  let accumulated = 0
  let keepFromIdx = pricedNodes.length
  for (let index = pricedNodes.length - 1; index >= 0; index -= 1) {
    accumulated += pricedNodes[index].tokens
    keepFromIdx = index
    if (accumulated >= retainTokens) break
  }
  if (keepFromIdx <= firstIdx) return null
  while (keepFromIdx > firstIdx && !balancedBefore(session, surfaceNodes[keepFromIdx])) {
    keepFromIdx -= 1
  }
  if (keepFromIdx <= firstIdx) return null
  return {
    start: surfaceNodes[firstIdx],
    end: surfaceNodes[keepFromIdx - 1],
  }
}

/**
 * Compact one session when its history has reached the stored session limit.
 * Returns without side effects for sessions without a limit, or when the limit
 * is at or above the model's own window (built-in compaction already covers it).
 */
async function compactForSessionCap(ctx, caps, agent, modelSelection, signal) {
  const session = agent.session
  const stored = caps.get(session.id)?.contextWindow ?? null
  if (stored === null) return
  const header = headerForStep(session, modelSelection)
  if (!header) return
  const compaction = compactionFor(ctx, agent)
  if (!compaction || typeof compaction.compactRegion !== 'function') return
  const target = header.config
  const info = await ctx.llm.resolveModelInfo(target.provider, target.model, signal)
  signal?.throwIfAborted()
  const modelWindow = info.context?.contextWindow
  if (!modelWindow || stored >= modelWindow) return
  const policy = compactionPolicy(compaction, target.provider, target.model)
  if (!policy.auto) return
  const reserved = target.maxTokens ?? info.defaultMaxTokens ?? 0
  const spec = computeSpec(policy, stored, reserved)
  if (spec === null) return

  let measurement = ctx.tokenMeter.measure(session, header)
  if (measurement.totalTokens < spec.thresholdTokens) return

  const pruner = prunerFor(ctx, agent)
  if (pruner !== undefined && typeof pruner.pruneSession === 'function') {
    pruner.pruneSession(session)
    measurement = ctx.tokenMeter.measure(session, header)
    if (measurement.totalTokens < spec.thresholdTokens) return
  }

  const attempts = Math.max(0, Math.floor(policy.compactionRetries)) + 1
  let result = null
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const range = selectCompactableRange(session, measurement, spec.retainTokens)
    if (range === null) break
    result = await compaction.compactRegion(range.start, range.end, agent, signal)
    signal?.throwIfAborted()
    measurement = ctx.tokenMeter.measure(session, header)
    if (measurement.totalTokens < spec.thresholdTokens) break
  }
  if (result !== null) {
    ctx.logger.info(
      `session-context-cap: compacted ${result.shadowedSeqs.length} nodes `
      + `(~${result.shadowedTokenCount} tokens) for session ${session.id} at limit ${stored}`,
    )
  }
  if (measurement.totalTokens >= spec.thresholdTokens) {
    ctx.logger.warn(
      `session-context-cap: session ${session.id} is still at ~${measurement.totalTokens} tokens `
      + `after compaction (session limit threshold ${spec.thresholdTokens})`,
    )
  }
}

/** Full per-session state for the client control. */
async function describeState(ctx, caps, sessionId) {
  const agent = ctx.agents.get(sessionId)
  if (!agent) throw new ApiError(404, 'This session is not open.')
  const session = agent.session
  const header = session.requestHeader()
  const current = agent.model?.current?.()
  const route = routeFrom(current, header, agent.options)
  const stored = caps.get(sessionId)?.contextWindow ?? null

  const state = {
    sessionId,
    cap: stored,
    supported: false,
    autoCompaction: true,
    model: route.provider && route.model
      ? { provider: route.provider, model: route.model, name: route.model }
      : null,
    modelWindow: null,
    maxWindow: null,
    minWindow: null,
    step: STEP,
    effectiveCap: null,
    effectiveWindow: null,
    threshold: null,
    ratio: FALLBACK_POLICY.thresholdRatio,
    headroomTokens: 0,
    reservedTokens: 0,
    usage: 0,
    percent: null,
  }
  if (!route.provider || !route.model) return { ...state, reason: 'no-model' }

  let info
  try {
    info = await ctx.llm.resolveModelInfo(route.provider, route.model)
  } catch (error) {
    ctx.logger.warn(`session-context-cap: could not resolve model ${route.provider}/${route.model}: ${messageOf(error)}`)
    return { ...state, reason: 'model-unavailable' }
  }
  const model = { provider: route.provider, model: route.model, name: info.name ?? route.model }
  const policy = compactionPolicy(compactionFor(ctx, agent), route.provider, route.model)
  const reserved = reservedFor(agent, header, info, route, current)
  let usage = 0
  try {
    usage = ctx.tokenMeter.measure(session, header).totalTokens
  } catch (error) {
    ctx.logger.warn(`session-context-cap: could not measure session ${sessionId}: ${messageOf(error)}`)
  }
  const next = {
    ...state,
    model,
    autoCompaction: policy.auto,
    ratio: policy.thresholdRatio,
    headroomTokens: policy.headroomTokens,
    reservedTokens: reserved,
    usage,
  }
  const modelWindow = info.context?.contextWindow ?? null
  if (modelWindow === null) return { ...next, reason: 'no-context-window' }

  next.modelWindow = modelWindow
  next.maxWindow = modelWindow
  next.effectiveCap = stored === null ? null : Math.min(stored, modelWindow)
  next.effectiveWindow = next.effectiveCap ?? modelWindow
  const spec = computeSpec(policy, next.effectiveWindow, reserved)
  next.threshold = spec === null ? null : spec.thresholdTokens
  next.percent = next.effectiveWindow > 0
    ? Math.min(100, Math.round(usage / next.effectiveWindow * 100))
    : null
  const minWindow = minimumWindow(policy, reserved, modelWindow)
  next.minWindow = minWindow
  if (!policy.auto) return { ...next, reason: 'auto-compaction-off' }
  if (minWindow === null) return { ...next, reason: 'window-too-small' }
  next.supported = true
  return next
}

function parseRequest(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return null
  const sessionId = body.sessionId
  if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > 512) return null
  if (body.action === 'read') return { action: 'read', sessionId }
  if (body.action === 'set') {
    const value = body.contextWindow
    if (value !== null && !(Number.isInteger(value) && value > 0)) return null
    return { action: 'set', sessionId, contextWindow: value }
  }
  return null
}

/**
 * Host plugin entry.
 * @param ctx - host context carrying the injected services.
 */
export async function apply(ctx) {
  const domain = await ctx.storageDomain.open({
    name: DOMAIN_NAME,
    version: 1,
    tables: {
      caps: { valueSchema: recordSchema },
    },
  })
  ctx.effect(() => () => domain.close(), 'session-context-cap: close storage domain')
  const caps = domain.table('caps')

  // Compact sessions that carry their own limit before each step is prepared.
  // Runs after the built-in pressure check in registration order; a cap below
  // the model window is always reached before the built-in threshold.
  ctx.on('agent/pre-step', async (payload, next) => {
    const { agent, signal, modelSelection } = payload
    if (!signal.aborted) {
      try {
        await compactForSessionCap(ctx, caps, agent, modelSelection, signal)
      } catch (error) {
        if (!signal.aborted) {
          ctx.logger.warn(
            `session-context-cap: pre-step compaction failed: ${messageOf(error)}; continuing the turn`,
          )
        }
      }
    }
    return next()
  })

  ctx.effect(() => ctx.connection.fetch.register({
    path: API_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    async fetch(request) {
      try {
        const contentType = request.headers.get('content-type')?.split(';')[0].trim()
        if (contentType !== 'application/json') {
          return json({ error: 'Expected a JSON request.' }, 415)
        }
        const parsed = parseRequest(await request.json().catch(() => null))
        if (parsed === null) return json({ error: 'Invalid context limit request.' }, 400)

        if (parsed.action === 'read') {
          return json(await describeState(ctx, caps, parsed.sessionId))
        }

        // set
        const state = await describeState(ctx, caps, parsed.sessionId)
        if (parsed.contextWindow === null) {
          await caps.delete(parsed.sessionId)
          return json(await describeState(ctx, caps, parsed.sessionId))
        }
        if (!state.supported) {
          return json({
            error: state.reason === 'auto-compaction-off'
              ? 'Automatic compaction is turned off, so a session limit cannot take effect.'
              : 'The current model cannot use a session context limit.',
            reason: state.reason,
          }, 409)
        }
        if (parsed.contextWindow < state.minWindow || parsed.contextWindow > state.maxWindow) {
          return json({
            error: `The session limit must be between ${state.minWindow} and ${state.maxWindow} tokens.`,
          }, 409)
        }
        if (computeSpec(
          compactionPolicy(compactionFor(ctx, ctx.agents.get(parsed.sessionId)), state.model.provider, state.model.model),
          parsed.contextWindow,
          state.reservedTokens,
        ) === null) {
          return json({ error: 'The session limit does not fit this model.' }, 409)
        }
        await caps.put(parsed.sessionId, { contextWindow: parsed.contextWindow })
        return json(await describeState(ctx, caps, parsed.sessionId))
      } catch (error) {
        if (error instanceof ApiError) return json({ error: error.message }, error.status)
        ctx.logger.warn(`session-context-cap: request failed: ${messageOf(error)}`)
        return json({ error: 'DSH could not read or save the session context limit.' }, 500)
      }
    },
  }), 'session-context-cap: http route')
}
