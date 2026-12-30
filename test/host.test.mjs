import assert from 'node:assert/strict'
import test from 'node:test'
import { apply } from '../host.js'

const API = '/api/dsh-session-context-cap'

function makeEvent(seq, type, data = {}) {
  return { seq, type, data }
}

function makeToolSession() {
  const nodes = [1, 2, 3, 4, 5, 6]
  const events = new Map([
    [1, makeEvent(1, 'system/message')],
    [2, makeEvent(2, 'user/message')],
    [3, makeEvent(3, 'assistant/message', { message: { content: [{ type: 'tool-call' }, { type: 'text' }] } })],
    [4, makeEvent(4, 'tool/result')],
    [5, makeEvent(5, 'assistant/message', { message: { content: [{ type: 'text' }] } })],
    [6, makeEvent(6, 'user/message')],
  ])
  const session = {
    id: 'session-a',
    surface: { nodes, replaceGeneration: 0 },
    eventAt: seq => events.get(seq),
    requestHeader: () => ({
      config: { provider: 'prov-a', model: 'model-a', maxTokens: 64000 },
      adapterDefaults: {},
    }),
  }
  return session
}

function createHarness(options = {}) {
  const tables = new Map()
  const handlers = new Map()
  const routes = new Map()
  const disposers = []
  let compactionCalls = []
  const measurements = new Map()

  const ctx = {
    logger: { info() {}, warn() {}, error() {} },
    effect(fn) {
      const disposer = fn()
      if (typeof disposer === 'function') disposers.push(disposer)
      return disposer
    },
    on(name, handler) {
      handlers.set(name, handler)
      return () => handlers.delete(name)
    },
    get(name) {
      if (name === 'toolResultPruner') return options.pruner
      if (name === 'compaction') return options.isolated === true ? undefined : ctx.compaction
      if (name === 'agentPresets') return ctx.agentPresets
      return undefined
    },
    agentPresets: {
      serviceFor(agent, name) {
        if (options.isolated !== true) return undefined
        return name === 'compaction' ? ctx.compaction : undefined
      },
    },
    storageDomain: {
      async open(spec) {
        for (const [name, table] of Object.entries(spec.tables)) {
          tables.set(name, table)
        }
        return {
          async close() {},
          table(name) {
            const store = new Map()
            return {
              get: key => store.get(key),
              put: async (key, value) => {
                tables.get(name).valueSchema.parse(value)
                store.set(key, value)
              },
              delete: async (key) => store.delete(key),
              _store: store,
            }
          },
        }
      },
    },
    agents: { get: id => options.agents?.get(id) },
    llm: {
      resolveModelInfo: async (provider, model) => {
        if (options.resolveModelInfo) return options.resolveModelInfo(provider, model)
        return {
          provider,
          id: model,
          name: `${provider}/${model}`,
          context: { contextWindow: 1_000_000 },
          defaultMaxTokens: 64000,
        }
      },
    },
    tokenMeter: {
      measure: (session, header) => {
        const value = measurements.get(session.id)
        if (typeof value === 'function') return value(session, header)
        return value ?? { totalTokens: 0, nodes: [] }
      },
    },
    compaction: {
      config: {
        auto: true,
        thresholdRatio: 0.8,
        headroomTokens: 65536,
        retainRatio: 0.16,
        compactionRetries: 1,
        modelPolicies: [],
      },
      async compactRegion(start, end, agent, signal) {
        compactionCalls.push({ start, end, signal, sessionId: agent.session.id })
        const value = measurements.get(agent.session.id)
        if (typeof value === 'object' && value !== null) {
          measurements.set(agent.session.id, { ...value, totalTokens: options.afterCompact ?? 10000 })
        }
        return { shadowedSeqs: [start, end], shadowedTokenCount: 1234 }
      },
    },
    connection: {
      fetch: {
        register(route) {
          routes.set(route.path, route)
          return () => routes.delete(route.path)
        },
      },
    },
  }

  return {
    ctx,
    handlers,
    routes,
    disposers,
    measurements,
    get compactionCalls() { return compactionCalls },
    resetCompaction() { compactionCalls = [] },
    setMeasurement(id, value) { measurements.set(id, value) },
    async call(action, payload = {}) {
      const route = routes.get(API)
      const request = new Request('http://127.0.0.1' + API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      })
      const response = await route.fetch(request)
      return { status: response.status, body: await response.json() }
    },
  }
}

async function setup(options = {}) {
  const session = makeToolSession()
  const agent = {
    session,
    options: { provider: 'prov-a', model: 'model-a' },
    model: { current: () => ({ provider: 'prov-a', model: 'model-a' }) },
  }
  const agents = options.agents ?? new Map([[session.id, agent]])
  if (options.isolated === true) agent.ctx = { get: () => undefined }
  const harness = createHarness({ ...options, agents })
  await apply(harness.ctx)
  harness.setMeasurement(session.id, {
    totalTokens: 180000,
    nodes: session.surface.nodes.map(seq => ({ seq, tokens: 30000 })),
  })
  return { harness, session, agent }
}

test('read reports the model window, limits, and threshold without a stored cap', async () => {
  const { harness, session } = await setup()
  const { status, body } = await harness.call('read', { sessionId: session.id })
  assert.equal(status, 200)
  assert.equal(body.cap, null)
  assert.equal(body.supported, true)
  assert.equal(body.modelWindow, 1_000_000)
  assert.equal(body.maxWindow, 1_000_000)
  assert.equal(body.ratio, 0.8)
  assert.equal(body.headroomTokens, 65536)
  assert.equal(body.reservedTokens, 64000)
  // 0.8 * 1M = 800K vs 1M - 64K output - 64K headroom = 872K -> threshold 800K
  assert.equal(body.threshold, 800000)
  assert.ok(body.minWindow > 64000 + 65536)
  assert.equal(body.effectiveCap, null)
  assert.equal(body.effectiveWindow, 1_000_000)
  assert.equal(body.usage, 180000)
  assert.equal(body.percent, 18)
})

test('set stores one session cap and leaves another session untouched', async () => {
  const { harness, session } = await setup()
  const saved = await harness.call('set', { sessionId: session.id, contextWindow: 200000 })
  assert.equal(saved.status, 200)
  assert.equal(saved.body.cap, 200000)
  assert.equal(saved.body.effectiveWindow, 200000)
  // min(200K * 0.8 = 160K, 200K - 64K output - 64K headroom = 70464) = 70464
  assert.equal(saved.body.threshold, 70464)
  assert.equal(saved.body.percent, 90)

  const other = await harness.call('read', { sessionId: 'session-b' })
  assert.equal(other.status, 404)
})

test('set validates integer range and reset deletes the cap', async () => {
  const { harness, session, agent } = await setup()
  const tooSmall = await harness.call('set', { sessionId: session.id, contextWindow: 1000 })
  assert.equal(tooSmall.status, 409)
  const tooBig = await harness.call('set', { sessionId: session.id, contextWindow: 2_000_000 })
  assert.equal(tooBig.status, 409)
  const notInteger = await harness.call('set', { sessionId: session.id, contextWindow: 200000.5 })
  assert.equal(notInteger.status, 400)

  await harness.call('set', { sessionId: session.id, contextWindow: 200000 })
  const reset = await harness.call('set', { sessionId: session.id, contextWindow: null })
  assert.equal(reset.status, 200)
  assert.equal(reset.body.cap, null)
  assert.equal(reset.body.effectiveWindow, 1_000_000)

  // a cap equal to the model window is accepted and behaves like the default
  const atMax = await harness.call('set', { sessionId: session.id, contextWindow: 1_000_000 })
  assert.equal(atMax.status, 200)
  assert.equal(atMax.body.cap, 1_000_000)
  assert.equal(atMax.body.effectiveCap, 1_000_000)
  assert.equal((await harness.call('read', { sessionId: session.id })).body.supported, true)
  void agent
})

test('pre-step compacts only the session carrying a cap, at its own threshold', async () => {
  const { harness, session } = await setup()
  const preStep = harness.handlers.get('agent/pre-step')
  assert.equal(typeof preStep, 'function')
  const payload = {
    agent: harness.ctx.agents.get(session.id),
    signal: new AbortController().signal,
    modelSelection: { provider: 'prov-a', model: 'model-a' },
  }
  let nextCalled = 0
  const next = async () => { nextCalled += 1; return { kind: 'accept' } }

  // No cap: measurement 180K is below the default 800K threshold -> no compaction.
  await preStep(payload, next)
  assert.equal(harness.compactionCalls.length, 0)
  assert.equal(nextCalled, 1)

  // With a 200K cap (threshold 70464), 180K triggers one compaction over a balanced range.
  await harness.call('set', { sessionId: session.id, contextWindow: 200000 })
  await preStep(payload, next)
  assert.equal(harness.compactionCalls.length, 1)
  // system node 1 is excluded; user 2 .. assistant 5 are compacted; user 6 is retained
  assert.deepEqual(
    { start: harness.compactionCalls[0].start, end: harness.compactionCalls[0].end },
    { start: 2, end: 5 },
  )
  assert.equal(nextCalled, 2)

  // After compaction lowers pressure, the next step does nothing.
  harness.resetCompaction()
  await preStep(payload, next)
  assert.equal(harness.compactionCalls.length, 0)
})

test('pre-step skips a cap at or above the model window and honours auto compaction off', async () => {
  const { harness, session } = await setup()
  await harness.call('set', { sessionId: session.id, contextWindow: 1_000_000 })
  const preStep = harness.handlers.get('agent/pre-step')
  const payload = {
    agent: harness.ctx.agents.get(session.id),
    signal: new AbortController().signal,
    modelSelection: { provider: 'prov-a', model: 'model-a' },
  }
  await preStep(payload, async () => ({ kind: 'accept' }))
  assert.equal(harness.compactionCalls.length, 0)

  // Smaller cap on a model whose window is 300K: 200K cap triggers at 300K window? 200K < 300K.
  harness.ctx.compaction.config.auto = false
  const read = await harness.call('read', { sessionId: session.id })
  assert.equal(read.body.supported, false)
  assert.equal(read.body.reason, 'auto-compaction-off')
  const rejected = await harness.call('set', { sessionId: session.id, contextWindow: 200000 })
  assert.equal(rejected.status, 409)
})

test('pre-step resolves compaction from the isolated agent preset realm', async () => {
  const { harness, session } = await setup({ isolated: true })
  // The root context exposes no compaction service in this composition; only
  // agentPresets.serviceFor(agent, 'compaction') reaches the preset engine.
  assert.equal(harness.ctx.get('compaction'), undefined)
  await harness.call('set', { sessionId: session.id, contextWindow: 200000 })
  const preStep = harness.handlers.get('agent/pre-step')
  await preStep({
    agent: harness.ctx.agents.get(session.id),
    signal: new AbortController().signal,
    modelSelection: { provider: 'prov-a', model: 'model-a' },
  }, async () => ({ kind: 'accept' }))
  assert.equal(harness.compactionCalls.length, 1)
})

test('pre-step uses the destination model window on a model switch', async () => {
  const { harness, session } = await setup({
    resolveModelInfo: async (provider, model) => ({
      provider,
      id: model,
      name: `${provider}/${model}`,
      context: { contextWindow: provider === 'prov-b' ? 300000 : 1_000_000 },
      defaultMaxTokens: 32000,
    }),
  })
  const agent = harness.ctx.agents.get(session.id)
  await harness.call('set', { sessionId: session.id, contextWindow: 200000 })
  const preStep = harness.handlers.get('agent/pre-step')
  // Switch to prov-b where 200K cap < 300K window and 180K usage exceeds its 170464 threshold.
  await preStep({
    agent,
    signal: new AbortController().signal,
    modelSelection: { provider: 'prov-b', model: 'model-b' },
  }, async () => ({ kind: 'accept' }))
  assert.equal(harness.compactionCalls.length, 1)
})
