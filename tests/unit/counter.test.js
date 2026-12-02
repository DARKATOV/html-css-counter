import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { activeCounter, initialState, keyToAction, MAX_COUNTERS, MAX_HISTORY, reduce, restore, step } from '../../src/counter.js'

const run = (state, ...actions) => actions.reduce(reduce, state)
const value = (state) => activeCounter(state).value

describe('step', () => {
  it('never goes below zero by default', () => {
    assert.equal(step(1, -5), 0)
    assert.equal(step(1, -5, { allowNegative: true }), -4)
  })
})

describe('reduce', () => {
  it('increments, decrements and resets', () => {
    const state = run(initialState(), { type: 'increment' }, { type: 'increment' }, { type: 'decrement' })
    assert.equal(value(state), 1)
    assert.equal(value(reduce(state, { type: 'reset' })), 0)
  })

  it('uses the counter step', () => {
    const state = run(initialState(), { type: 'setStep', step: 10 }, { type: 'increment' }, { type: 'increment' })
    assert.equal(value(state), 20)
    assert.equal(reduce(state, { type: 'setStep', step: 7 }), state, 'only known steps')
  })

  it('allows negatives only when enabled, and clamps when disabled again', () => {
    let state = run(initialState(), { type: 'decrement' })
    assert.equal(value(state), 0)
    state = run(state, { type: 'toggleNegative' }, { type: 'decrement' }, { type: 'decrement' })
    assert.equal(value(state), -2)
    state = reduce(state, { type: 'toggleNegative' })
    assert.equal(value(state), 0)
  })

  it('returns the same state when nothing changes', () => {
    const state = initialState()
    assert.equal(reduce(state, { type: 'decrement' }), state)
    assert.equal(reduce(state, { type: 'unknown' }), state)
    assert.equal(reduce(state, { type: 'undo' }), state)
  })

  it('undoes value changes across counters', () => {
    let state = run(initialState(), { type: 'increment' }, { type: 'add', name: 'B', id: 'b' }, { type: 'increment' })
    state = reduce(state, { type: 'undo' })
    assert.equal(value(state), 0)
    state = reduce(state, { type: 'undo' })
    assert.notEqual(state.activeId, 'b', 'undo selects the counter it changes')
    assert.equal(value(state), 0)
    assert.equal(state.history.length, 0)
  })

  it('keeps a bounded history', () => {
    const actions = Array.from({ length: MAX_HISTORY + 10 }, () => ({ type: 'increment' }))
    assert.equal(run(initialState(), ...actions).history.length, MAX_HISTORY)
  })

  it('adds, selects, renames and removes counters', () => {
    let state = run(initialState(), { type: 'add', id: 'b' }, { type: 'add', name: '  Cafés   del día ', id: 'c' })
    assert.deepEqual(state.counters.map((c) => c.name), ['Contador', 'Contador 2', 'Cafés del día'])
    assert.equal(state.activeId, 'c')
    state = run(state, { type: 'select', id: 'b' }, { type: 'rename', name: 'Vueltas' }, { type: 'rename', name: '   ' })
    assert.equal(activeCounter(state).name, 'Vueltas')
    assert.equal(reduce(state, { type: 'select', id: 'nope' }), state)
    state = reduce(state, { type: 'remove' })
    assert.deepEqual(state.counters.map((c) => c.id).includes('b'), false)
    assert.equal(state.activeId, 'c')
  })

  it('caps the number of counters and never removes the last one', () => {
    const adds = Array.from({ length: 20 }, () => ({ type: 'add' }))
    assert.equal(run(initialState(), ...adds).counters.length, MAX_COUNTERS)
    const single = run(initialState(), { type: 'increment' }, { type: 'remove' })
    assert.equal(single.counters.length, 1)
    assert.equal(value(single), 0)
  })
})

describe('restore', () => {
  it('rebuilds saved counters', () => {
    const saved = { counters: [{ id: 'a', name: 'A', value: 3, step: 5, allowNegative: false }], activeId: 'a' }
    assert.deepEqual(restore(saved), { ...saved, history: [] })
  })

  it('drops invalid data', () => {
    assert.equal(restore(null).counters.length, 1)
    assert.equal(restore({ counters: 'x' }).counters.length, 1)
    const state = restore({ counters: [{ id: 'a', name: 'A', value: 1.5, step: 1 }, { id: 'b', name: 'B', value: -4, step: 1 }], activeId: 'zzz' })
    assert.deepEqual(state.counters.map((c) => [c.id, c.value]), [['b', 0]])
    assert.equal(state.activeId, 'b')
  })
})

describe('keyToAction', () => {
  it('maps keys to actions', () => {
    assert.deepEqual(keyToAction({ key: '+' }), { type: 'increment' })
    assert.deepEqual(keyToAction({ key: 'ArrowDown' }), { type: 'decrement' })
    assert.deepEqual(keyToAction({ key: '0' }), { type: 'reset' })
    assert.deepEqual(keyToAction({ key: 'z', ctrlKey: true }), { type: 'undo' })
    assert.deepEqual(keyToAction({ key: 'Z', metaKey: true }), { type: 'undo' })
    assert.equal(keyToAction({ key: '+', ctrlKey: true }), null)
    assert.equal(keyToAction({ key: 'a' }), null)
  })
})
