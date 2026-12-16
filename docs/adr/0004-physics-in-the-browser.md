# 0004. Physics in the browser

- **Status:** Accepted
- **Type:** Technical
- **Date:** 2026-12-15
- **Related:** [0000](0000-tech-stack.md), [0006](0006-predict-before-check.md)

## Context

The gallery has to animate six periodic three-body orbits (Lagrange, figure-eight, Butterfly I, Goggles, Moth I and
Yin-Yang I), and finding their initial conditions is part of the brief. The brief also suggests letting users search
for their own orbits. In `/orbits/explorer` the three bodies start in a line and the learner picks only two
velocities, as in the 2013 search by Šuvakov and Dmitrašinović. Tuning one orbit takes dozens of attempts, each a long
integration.

### Constraints

- **Imposed:** six orbits, an animated simulation with playback controls, and a shareable URL per orbit.
- **Chosen:** all physics runs in the browser, from one pure TypeScript package (`@gravitum/physics`) shared by the
  web, its Web Workers and the tutor's server tools. One implementation means the lab, the gallery and the tutor can
  never disagree on a number. The page must never freeze while it computes.

## Decision

### One integrator that conserves what it should

The three-body problem uses Yoshida's fourth-order symplectic integrator with a fixed step. A symplectic method keeps
energy from drifting over long runs, which is what lets a periodic orbit keep closing on screen instead of slowly
spiralling apart. The trajectory that is drawn comes from the same integration as the numbers on screen, so picture and
measurement always agree.

### Orbit search off the main thread

Each attempt in the explorer integrates the system and measures how close it comes back to where it started. "Refine"
runs a pattern search: it tries neighbouring velocities, keeps whichever returns closer, and otherwise narrows the
step. It needs no derivatives, which keeps it short and testable. Close encounters between two bodies are marked as
collisions and avoided rather than resolved, because a fixed step cannot follow them faithfully.

All of it runs in a Web Worker. The page stays responsive and receives each improvement as it is found, and the URL
keeps the velocities so a find can be shared.

### A fast, coarse map that only points the way

Below the explorer, a map of exits shows where closed orbits might be. At full precision it would take tens of
seconds, so it uses a coarser step and a small pool of Web Workers, and shows up in a few seconds. Clicking a cell runs
that exit at full precision, so every number the learner reads comes from the precise measurement.

### Property tests on physical laws

The six catalog orbits are very special cases, so example tests alone prove little. Property tests generate random
initial states and check the laws the code must obey: the force is symmetric, scales with the inverse square and with
each mass; three bodies conserve momentum and energy, run backwards when their velocities flip, and behave the same
when translated or rotated. Each tolerance matches what the method can promise: rounding for what a symplectic method
keeps exactly, the method's own error for energy. States keep the bodies apart, so a failure points at the physics and
not at a near collision.

The same laws show up where nobody checks them. The two bodies in the easter egg dialog that opens after typing
↑ ↑ ↓ ↓ ← → ← → B A obey Kepler's third law.

## Alternatives considered

| Option                                                 | Why not                                                                                  |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Newton's method, as Li and Liao used                   | Converges faster but needs the monodromy matrix; not worth it for three starting points. |
| The return map at full precision                       | Tens of seconds for a map that only guides the eye.                                      |
| A cloud of 200 perturbed copies in the divergence view | Added noise to the plate without teaching more than the single perturbed copy.           |

## Consequences

- **Gains:** from its three starting points the explorer converges in 2 to 3 seconds to orbits that close with an
  error below 10⁻³, without freezing the page. The physics is tested against the laws it implements, not only against
  known answers.
- **Costs we accept:** close encounters are avoided instead of resolved, so the explorer cannot find orbits that need
  them. The coarse map can misjudge a very close encounter, which only affects a hint. Few runs per property keep the
  suite under a second, at the cost of exploring fewer states per run.
- **Revisit if:** the explorer needs orbits with close encounters, or more starting families.

## Verification

Example tests check that the six catalog orbits close. The property suite runs in under a second; fast-check prints
the seed when a property fails. E2E scenarios cover the gallery, the detail view and the explorer.
