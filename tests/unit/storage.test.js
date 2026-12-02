import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { reduce, initialState } from '../../src/counter.js'
import { load, save } from '../../src/storage.js'

const memory = () => {
  const data = new Map()
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
}

describe('storage', () => {
  it('round-trips counters without the undo history', () => {
    const storage = memory()
    const state = reduce(initialState(), { type: 'increment' })
    save(state, storage)
    const loaded = load(storage)
    assert.deepEqual(loaded.counters, state.counters)
    assert.deepEqual(loaded.history, [])
  })

  it('survives broken or blocked storage', () => {
    const broken = { getItem: () => '{not json', setItem: () => { throw new Error('quota') } }
    assert.equal(load(broken).counters.length, 1)
    assert.doesNotThrow(() => save(initialState(), broken))
    assert.equal(load(null).counters.length, 1)
  })
})
