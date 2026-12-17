# 0005. Accessibility and responsive layout

- **Status:** Accepted
- **Type:** Technical
- **Date:** 2026-12-15
- **Related:** [0001](0001-ai-tutor.md)

## Context

The site teaches with interactive labs, SVG plates, animated canvases and a side tutor. All of it has to work with a
keyboard and a screen reader, respect `prefers-reduced-motion`, and hold up when zoomed or at 320 px. The tutor moves
experiments and jumps to chapters, so seeing it next to the page helps, but docking the panel narrows the content: the
canvases and charts reflow and the reading position jumps. At 1024 px a docked panel left the page about 600 px wide.

### Constraints

- **Imposed:** keyboard navigation, visible focus, enough contrast, and an app that works well on mobile and desktop.
- **Chosen:** WCAG 2.2 AA as the bar, checked by axe on every route in both languages.

## Decision

### WCAG 2.2 AA, checked by axe

The scenarios in `apps/web/e2e/features/accessibility.feature` run axe with the `wcag2a`, `wcag2aa`, `wcag21a`,
`wcag21aa`, `wcag22aa` and `best-practice` tags, with no rule disabled, on every route, in Spanish and English, and in
the important states: prediction open and revealed, filtered gallery, settings, empty tutor, tutor with a conversation,
with history and with an offline quiz. Before each scan they wait for finite animations to end, because a fade halfway
through skews the contrast.

- The "Skip to content" link is the first focus stop and leads to `main`, which takes focus without an outline.
- Each prediction panel is a region with its own name ("Prediction: " plus the question), because book I has several
  and axe requires distinct names.
- The apple falling on the home page repeats twice and stops. Its moving phases add up to under five seconds, so it
  needs no pause control (WCAG 2.2.2). The other continuous animations (orbits, the solar system, the divergence
  comparison) have a pause button and start paused under `prefers-reduced-motion`.
- Grids that only define columns at breakpoints declare `grid-cols-1` on mobile, so a wide table or plate never pushes
  the page past 320 px.
- Source titles in Latin, Italian, German or French carry `lang`.
- Key sequences listened for on the whole page ignore keys while focus is in an editable field or Ctrl, Meta or Alt is
  held, so typing in the tutor never triggers them.

### The tutor docks only on wide screens

- From 1280 px (`xl`) the panel docks. The page gives up its width with a `padding` transition, and while it opens or
  closes the first visible block (heading, paragraph, list item, figure or canvas) is pinned so it keeps its place in
  the viewport.
- Below 1280 px the panel overlays without touching the content: a side panel from 1024 to 1279 px and a bottom sheet on
  mobile.
- The tutor is non-modal everywhere. It closes with Escape and returns focus to the button that opened it, and `Alt+T`
  opens it.
- Under `prefers-reduced-motion` the transition becomes a single jump, which the same anchoring corrects.

## Alternatives considered

| Option                                        | Why not                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| The tutor as a modal dialog with a focus trap | It is meant to be used while reading and running labs.                                |
| A pause control for the falling apple         | Adds a button to a decorative illustration that already stops by itself.              |
| Always docking the tutor                      | Leaves the page unreadable on medium screens.                                         |
| Always overlaying the tutor                   | Covers the experiments the tutor is running on wide screens.                          |
| The browser's `overflow-anchor`               | Safari does not support it, and it corrects the transition frame by frame unreliably. |

## Consequences

- **Gains:** axe catches regressions on every route and state in CI. Overlaying where space is short avoids reflow and
  lost reading position.
- **Costs we accept:** axe only finds mechanical issues. Focus order, focus movement and alternative texts were checked
  by hand and have no automated guard.
- **Revisit if:** a new interactive pattern does not fit the non-modal tutor, or a new route or state is added without
  an axe scenario.

## Verification

`accessibility.feature` runs on desktop and mobile in `pnpm test:e2e`, and the Quality Gate runs it before anything merges.
