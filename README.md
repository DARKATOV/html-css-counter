<h1 align="center">Contador</h1>

<p align="center">
  A dependency-free counter web app: several named counters, configurable steps, undo and keyboard shortcuts.<br>
  <a href="https://darkatov.github.io/html-css-counter/"><strong>Live demo »</strong></a>
</p>

<p align="center">
  <a href="https://github.com/DARKATOV/html-css-counter/actions/workflows/ci.yml"><img src="https://github.com/DARKATOV/html-css-counter/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/dependencies-0-2ea44f" alt="No dependencies">
  <img src="https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?logo=javascript&logoColor=000" alt="ES modules">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

<p align="center">
  <img src="docs/dark.webp" width="280" alt="Dark theme with three counters">
  <img src="docs/light.webp" width="280" alt="Light theme">
</p>

## Features

- **Several counters** (up to 12), each with its own name, value, step and rules, as keyboard-navigable tabs.
- **Steps** of 1, 5, 10 or 100, and an option to allow negative values.
- **Undo** the last changes, reset and delete with confirmation.
- **Keyboard**: `+` / `↑` add, `-` / `↓` subtract, `0` resets, `Ctrl+Z` undoes.
- **Remembers everything** between visits (localStorage) and keeps working if storage is blocked.
- **Installable** on a phone through its web app manifest; light and dark themes; accessible names and live announcements.

## How it works

```text
index.html, styles.css
src/
├── counter.js   Pure reducer: reduce(state, action) → new state, plus key mapping and storage validation
├── storage.js   localStorage load/save, safe when storage is unavailable
└── main.js      Renders the state and turns clicks and keys into actions
```

All the rules live in `counter.js` and never touch the DOM, so they are covered by fast unit tests; the UI just re-renders from the state after each action.

## Development

```bash
npm install
npm start           # http://localhost:8080
npm run lint
npm test            # node:test unit tests
npm run test:e2e    # Playwright on desktop and mobile
```

## History

The 2023 version was a plus/minus input built with jQuery, a CSS framework and an icon font: about 210 kB for one number. The 2026 version is a few kilobytes of native code with more features and tests.

---

Made by **Ato Pérez** · [atoperez.dev](https://atoperez.dev) · [Ato Labs](https://atolabsofficial.com) · [MIT License](LICENSE)
