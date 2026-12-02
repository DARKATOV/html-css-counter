import { activeCounter, keyToAction, MAX_COUNTERS, reduce, STEPS } from './counter.js'
import { load, save } from './storage.js'

const $ = (selector) => document.querySelector(selector)
const ui = {
  tabs: $('#tabs'),
  add: $('#add'),
  name: $('#name'),
  value: $('#value'),
  plus: $('#plus'),
  minus: $('#minus'),
  steps: $('#steps'),
  negative: $('#negative'),
  undo: $('#undo'),
  reset: $('#reset'),
  remove: $('#remove'),
}

let state = load()

const format = new Intl.NumberFormat('es-ES')

function dispatch(action) {
  const next = reduce(state, action)
  if (next === state) return
  const before = activeCounter(state)
  state = next
  save(state)
  render()
  const after = activeCounter(state)
  if (after.id === before.id && after.value !== before.value) {
    ui.value.classList.remove('bump')
    void ui.value.offsetWidth // restart the animation
    ui.value.classList.add('bump')
    navigator.vibrate?.(10)
  }
}

function renderTabs() {
  const tabs = state.counters.map((counter) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'tab'
    button.setAttribute('role', 'tab')
    button.setAttribute('aria-selected', String(counter.id === state.activeId))
    button.tabIndex = counter.id === state.activeId ? 0 : -1
    const name = document.createElement('span')
    name.textContent = counter.name
    const value = document.createElement('b')
    value.textContent = format.format(counter.value)
    button.append(name, value)
    button.addEventListener('click', () => dispatch({ type: 'select', id: counter.id }))
    return button
  })
  ui.tabs.replaceChildren(...tabs)
  ui.add.disabled = state.counters.length >= MAX_COUNTERS
}

function render() {
  const counter = activeCounter(state)
  renderTabs()
  if (document.activeElement !== ui.name) ui.name.value = counter.name
  ui.value.value = format.format(counter.value)
  ui.value.setAttribute('aria-label', `${counter.name}: ${format.format(counter.value)}`)
  ui.plus.setAttribute('aria-label', `Sumar ${counter.step}`)
  ui.minus.setAttribute('aria-label', `Restar ${counter.step}`)
  ui.minus.disabled = !counter.allowNegative && counter.value === 0
  for (const button of ui.steps.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.step) === counter.step))
  }
  ui.negative.checked = counter.allowNegative
  ui.undo.disabled = state.history.length === 0
  ui.remove.textContent = state.counters.length > 1 ? 'Borrar contador' : 'Poner a cero'
  document.title = `${format.format(counter.value)} · ${counter.name}`
}

ui.steps.append(
  ...STEPS.map((value) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.step = String(value)
    button.textContent = `±${value}`
    button.addEventListener('click', () => dispatch({ type: 'setStep', step: value }))
    return button
  }),
)

ui.plus.addEventListener('click', () => dispatch({ type: 'increment' }))
ui.minus.addEventListener('click', () => dispatch({ type: 'decrement' }))
ui.undo.addEventListener('click', () => dispatch({ type: 'undo' }))
ui.negative.addEventListener('change', () => dispatch({ type: 'toggleNegative' }))
ui.reset.addEventListener('click', () => {
  if (activeCounter(state).value === 0 || confirm('¿Poner este contador a cero?')) dispatch({ type: 'reset' })
})
ui.remove.addEventListener('click', () => {
  const counter = activeCounter(state)
  if (state.counters.length === 1 || confirm(`¿Borrar «${counter.name}»?`)) dispatch({ type: 'remove' })
})
ui.add.addEventListener('click', () => {
  dispatch({ type: 'add' })
  ui.name.focus()
  ui.name.select()
})
ui.name.addEventListener('change', () => dispatch({ type: 'rename', name: ui.name.value }))
ui.name.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') ui.name.blur()
})

ui.tabs.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  event.preventDefault()
  event.stopPropagation()
  const index = state.counters.findIndex((c) => c.id === state.activeId)
  const delta = event.key === 'ArrowRight' ? 1 : -1
  const next = state.counters[(index + delta + state.counters.length) % state.counters.length]
  dispatch({ type: 'select', id: next.id })
  ui.tabs.querySelector('[aria-selected="true"]')?.focus()
})

document.addEventListener('keydown', (event) => {
  // Typing in the name field must not count; checkboxes and buttons keep the shortcuts.
  const target = event.target
  if (target.matches?.('input:not([type]), input[type="text"], textarea') || target.closest?.('[role="tablist"]')) return
  const action = keyToAction(event)
  if (!action) return
  event.preventDefault()
  dispatch(action)
})

render()
