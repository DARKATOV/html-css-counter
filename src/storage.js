import { initialState, restore } from './counter.js'

const KEY = 'contador:v2'

/** localStorage can be missing or throw (private mode); the app keeps working in memory. */
export function load(storage = safeStorage()) {
  try {
    return restore(JSON.parse(storage?.getItem(KEY) ?? 'null'))
  } catch {
    return initialState()
  }
}

export function save(state, storage = safeStorage()) {
  try {
    const { counters, activeId } = state
    storage?.setItem(KEY, JSON.stringify({ counters, activeId }))
  } catch {
    // quota exceeded or storage blocked
  }
}

function safeStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}
