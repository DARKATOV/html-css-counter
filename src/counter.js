/**
 * Pure counter logic. reduce(state, action) returns a new state and never
 * mutates the previous one, so the UI can re-render from scratch and the
 * rules can be tested without a browser.
 */

export const MAX_COUNTERS = 12
export const MAX_HISTORY = 50
export const STEPS = [1, 5, 10, 100]

/** Applies a delta, never going below zero unless negatives are allowed. */
export function step(value, delta, { allowNegative = false } = {}) {
  const next = value + delta
  return allowNegative ? next : Math.max(0, next)
}

let sequence = 0
const newId = () => globalThis.crypto?.randomUUID?.() ?? `c${Date.now().toString(36)}${(sequence++).toString(36)}`

export function newCounter(name = 'Contador', id = newId()) {
  return { id, name, value: 0, step: 1, allowNegative: false }
}

export function initialState() {
  const first = newCounter()
  return { counters: [first], activeId: first.id, history: [] }
}

export const activeCounter = (state) => state.counters.find((c) => c.id === state.activeId) ?? state.counters[0]

const cleanName = (name, fallback) => {
  const trimmed = String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
  return trimmed || fallback
}

function updateCounter(state, id, change) {
  return { ...state, counters: state.counters.map((c) => (c.id === id ? { ...c, ...change(c) } : c)) }
}

/** Changes a value and remembers the previous one for undo. */
function setValue(state, id, value) {
  const counter = state.counters.find((c) => c.id === id)
  if (!counter || counter.value === value) return state
  const history = [...state.history, { id, value: counter.value }].slice(-MAX_HISTORY)
  return { ...updateCounter(state, id, () => ({ value })), history }
}

/**
 * @param {ReturnType<typeof initialState>} state
 * @param {{type: string, [key: string]: unknown}} action
 */
export function reduce(state, action) {
  const current = activeCounter(state)
  switch (action.type) {
    case 'increment':
      return setValue(state, current.id, step(current.value, current.step, current))
    case 'decrement':
      return setValue(state, current.id, step(current.value, -current.step, current))
    case 'reset':
      return setValue(state, current.id, 0)
    case 'undo': {
      const last = state.history.at(-1)
      if (!last) return state
      const restored = updateCounter(state, last.id, () => ({ value: last.value }))
      return { ...restored, activeId: last.id, history: state.history.slice(0, -1) }
    }
    case 'setStep':
      return STEPS.includes(action.step) ? updateCounter(state, current.id, () => ({ step: action.step })) : state
    case 'toggleNegative':
      return updateCounter(state, current.id, (c) => ({
        allowNegative: !c.allowNegative,
        value: c.allowNegative ? Math.max(0, c.value) : c.value,
      }))
    case 'rename':
      return updateCounter(state, current.id, (c) => ({ name: cleanName(action.name, c.name) }))
    case 'add': {
      if (state.counters.length >= MAX_COUNTERS) return state
      const counter = newCounter(cleanName(action.name, `Contador ${state.counters.length + 1}`), action.id)
      return { ...state, counters: [...state.counters, counter], activeId: counter.id }
    }
    case 'remove': {
      if (state.counters.length === 1) return reduce(state, { type: 'reset' })
      const index = state.counters.findIndex((c) => c.id === current.id)
      const counters = state.counters.filter((c) => c.id !== current.id)
      const next = counters[Math.min(index, counters.length - 1)]
      return { counters, activeId: next.id, history: state.history.filter((h) => h.id !== current.id) }
    }
    case 'select':
      return state.counters.some((c) => c.id === action.id) ? { ...state, activeId: action.id } : state
    default:
      return state
  }
}

/** Validates data read from storage; anything unexpected yields a fresh state. */
export function restore(data) {
  const valid = (c) =>
    c && typeof c.id === 'string' && typeof c.name === 'string' && Number.isSafeInteger(c.value) && STEPS.includes(c.step)
  if (!data || !Array.isArray(data.counters)) return initialState()
  const counters = data.counters
    .filter(valid)
    .slice(0, MAX_COUNTERS)
    .map((c) => ({
      id: c.id,
      name: cleanName(c.name, 'Contador'),
      value: c.allowNegative ? c.value : Math.max(0, c.value),
      step: c.step,
      allowNegative: Boolean(c.allowNegative),
    }))
  if (counters.length === 0) return initialState()
  const activeId = counters.some((c) => c.id === data.activeId) ? data.activeId : counters[0].id
  return { counters, activeId, history: [] }
}

/** Maps a keyboard event to an action, or null. */
export function keyToAction({ key, ctrlKey = false, metaKey = false }) {
  if ((ctrlKey || metaKey) && key.toLowerCase() === 'z') return { type: 'undo' }
  if (ctrlKey || metaKey) return null
  switch (key) {
    case '+':
    case '=':
    case 'ArrowUp':
    case 'ArrowRight':
      return { type: 'increment' }
    case '-':
    case 'ArrowDown':
    case 'ArrowLeft':
      return { type: 'decrement' }
    case '0':
      return { type: 'reset' }
    default:
      return null
  }
}
