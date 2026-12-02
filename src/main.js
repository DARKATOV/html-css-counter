import { step } from './counter.js'

const output = document.querySelector('#value')
let value = 0

function render() {
  output.value = String(value)
}

document.querySelector('#plus').addEventListener('click', () => {
  value = step(value, 1)
  render()
})
document.querySelector('#minus').addEventListener('click', () => {
  value = step(value, -1)
  render()
})

render()
