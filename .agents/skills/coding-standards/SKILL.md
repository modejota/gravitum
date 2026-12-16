---
name: coding-standards
description: Implement with clear orchestration, strong interfaces, and happy-path-first design. Use when writing, refactoring or reviewing code in this repository.
---

Implement the requested change, but optimize the design for the normal user flow. If the happy path is 95% of runtime behavior, it should be approximately 95% of the code readers see.

Understand the real use case before choosing abstractions. Preserve good repository patterns; do not impose a generic architecture.

## Design Vocabulary

Translate the intent into established software design language:

| Desired quality                                        | Established terminology                                                           |
| ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Main methods read almost like English                  | Composed Method, intention-revealing interface, use-case orchestration            |
| Orchestrators call well-named services                 | Application Service, Use Case Interactor, Transaction Script                      |
| Ugly mechanics stay below a clean interface            | Information hiding, deep modules, complexity pulled downward                      |
| Domain logic does not contain process and network code | Functional Core / Imperative Shell, Ports and Adapters                            |
| Code is organized around user behavior                 | Vertical Slice Architecture, use-case-driven architecture, Screaming Architecture |
| Types enforce invariants                               | Type-driven design, making illegal states unrepresentable                         |
| Boundary checks produce trusted values                 | Parse, Don't Validate, smart constructors, refinement types                       |
| Constructors and assertions enforce contracts          | Design by Contract, preconditions, postconditions, invariants                     |
| Invalid conditions leave before the normal flow        | Guard clauses, fail-fast design                                                   |
| Imagined requirements do not create code               | YAGNI, evolutionary design, avoid speculative generality                          |
| Reuse follows real repetition                          | Rule of Three, semantic compression                                               |
| Helpers hide meaningful complexity                     | Deep rather than shallow modules, locality of behavior                            |
| State and behavior have one owner                      | Encapsulation, Tell Don't Ask, Information Expert                                 |
| A module earns its place when deleting it would hurt   | Deletion test, depth as leverage, locality                                        |
| Indirection exists only where behavior varies          | Seams, one adapter is hypothetical and two are real                               |
| One concept keeps one name everywhere                  | Ubiquitous Language                                                               |
| The code says what; a short record says why            | Architecture Decision Records                                                     |

## Patterns Must Pay Rent

Patterns, layers, abstractions, objects, interfaces, and files are costs. Use them only when they produce a concrete readability, maintenance, correctness, testing, or change-isolation gain larger than their cost.

- a pattern name is vocabulary for a design that emerged, not a requirement to manufacture that design
- start with the smallest honest use-case implementation, often a direct Transaction Script or vertical slice
- extract a port, repository, service, value object, or module only when it owns a real invariant, hides real complexity, has multiple real implementations, removes stable duplication, or creates a proven boundary
- judge an abstraction by total system cost: implementation lines, interfaces, files, call hops, configuration, tests, and concepts a reader must learn
- an abstraction that moves ten obvious lines into five files is negative value
- apply the deletion test: imagine deleting the module; if its complexity vanishes it was a pass-through, and if the complexity reappears across its callers it earns its place
- one adapter is a hypothetical seam and two adapters make a real one; do not introduce a port until something actually varies across it, such as a production integration and a test fake
- do not create `Controller -> Service -> Repository` chains because a diagram, framework, blog post, or pattern says they should exist

Screaming Architecture does not mean “add architecture layers.” It means the system should reveal its domain and use cases instead of its frameworks. `invoice/pay.ts` can scream the use case more clearly than `controllers/`, `services/`, and `repositories/` full of pass-through methods.

DON'T apply a repository pattern to ten obvious lines:

```ts
class UserController {
  constructor(private service: UserService) {}
  get(id: string) {
    return this.service.get(id)
  }
}

class UserService {
  constructor(private repository: UserRepository) {}
  get(id: string) {
    return this.repository.get(id)
  }
}

class UserRepository {
  get(id: string) {
    return database.selectUser(id)
  }
}
```

DO keep a simple use case simple:

```ts
async function getUser(id: UserID) {
  return database.selectUser(id)
}
```

## 1. Happy-Path-First Orchestration

Top-level methods coordinate a use case. They should call well-named domain methods, interfaces, and services. They should not contain parsing, process plumbing, protocol details, state surgery, or long validation branches.

DON'T make the orchestrator own every detail:

```ts
async function update(input: string) {
  if (!input) throw new Error('missing version')
  const child = spawn('wsl', ['bash', '-lc', buildScript(input)])
  const result = await collectOutput(child)
  if (result.code !== 0) throw new Error(result.stderr)
  const installed = parseVersion(await runVersionCommand())
  if (installed !== input) throw new Error('wrong version')
  await killExistingProcess()
  await startProcess()
}
```

DO expose the use case and push mechanics behind deep boundaries:

```ts
async function update(version: Version) {
  await server.stop()
  await cli.install(version)
  await cli.requireVersion(version)
  await server.start()
}
```

## 2. Progressive Disclosure And Guard Clauses

Use progressive disclosure:

- show the happy path first
- move necessary mechanics behind narrow, strongly named boundaries
- isolate ugly platform or integration logic in the lowest-level small method that owns it
- prefer early guards, returns, assertions, and throws so invalid inputs and failed invariants leave immediately
- keep the valid path flat and linear; do not nest it inside defensive branches
- let errors reach the existing user-facing boundary unless recovery is an explicit product requirement

## 3. Deliberate Interfaces And Behavior Ownership

Design interfaces deliberately:

- names must describe domain intent, not implementation mechanics
- give each domain concept one canonical name and use it in code, tests, UI copy, and LLM prompts and tool definitions; do not alternate synonyms
- an interface is everything a caller must know: types, invariants, ordering, error modes, units, and cost; keep that whole surface small, not just the signature
- dependencies should be explicit and required dependencies should be impossible to omit
- prefer small cohesive interfaces over bags of callbacks, booleans, and optional behavior switches
- put state and its invariants behind one owner
- keep IO in infrastructure and integrations; keep domain decisions out of wrappers
- use classes, services, value objects, or modules when they provide real encapsulation, identity, lifecycle, or polymorphism; do not use OOP as ceremony

DON'T let one concept drift across synonyms:

```ts
const client = await fetchCustomer(id)
renderAccountCard(client)
```

DO keep the domain term stable from storage to screen:

```ts
const customer = await fetchCustomer(id)
renderCustomerCard(customer)
```

## 4. Type-Driven Invariants

Use the type system as design:

- make invalid states unrepresentable where practical
- parse and validate external, persisted, IPC, and network data once at the boundary
- use domain types for meaningful IDs, versions, paths, URLs, states, and results
- return values that answer the caller's actual question
- do not use `any`, loose string protocols, or nullable states when a precise type can express the contract

Make invariants executable:

- enforce invariants through constructors, schemas, value objects, branded types, required parameters, and narrow method signatures
- use guards and assertions for conditions that must already be true at a callsite
- make required state explicit in parameters instead of reading optional ambient state deep in the flow

DON'T validate raw values and then throw away what the check proved:

```ts
validateVersion(input)
await install(input) // still a raw string
```

DO parse into a trusted domain value once:

```ts
const version = Version.parse(input)
await install(version)
```

DON'T represent mutually exclusive states with nullable fields and booleans:

```ts
type Server = {
  starting: boolean
  url?: string
  error?: string
}
```

DO model the legal states directly:

```ts
type ServerState =
  | { kind: 'stopped' }
  | { kind: 'starting' }
  | { kind: 'ready'; url: ServerUrl }
  | { kind: 'failed'; error: ServerError }
```

DON'T pass a loose bag of optional callbacks and behavior flags:

```ts
createServer({ start, stop, read, retry: true, legacy: false })
```

DO require a cohesive interface that answers the caller's real needs:

```ts
createServer({ process: ServerProcess, cli: WslCli })
```

## 5. Evidence Before Complexity

Be pragmatic:

- prefer one obvious path and one source of truth
- prefer standard-library features and established packages over custom implementations; check existing dependencies first and add a dependency only when it earns its cost
- remove duplication, stale compatibility code, speculative safeguards, theoretical race handling, and fallback chains
- do not defend against theoretical or unproven edge cases; wait until a real runtime, log, test reproduction, persisted state, or user report proves the case exists
- when runtime evidence proves an edge case, fix the smallest real failure at the boundary that owns it; do not build a general defense system around one incident
- do not preserve a bad interface only to avoid changing internal callsites
- do not create a helper for every line; extract only a real concept, reusable operation, or complex boundary
- prefer less code, fewer names, fewer branches, and net-negative diffs when behavior permits

DON'T add lifecycle machinery for an imagined race:

```ts
const attempts = new Map<ID, number>()
// counters, stale ownership checks, retries, cleanup, and fallback paths
// added because two calls might theoretically overlap
```

DO implement the observed flow directly:

```ts
await stopServer(id)
await installCli(version)
await startServer(id)
```

When a real runtime later reports `Text file busy`, use that evidence to add the smallest owned fix: make `stopServer` await process exit before installation. Do not build a general lifecycle framework.

## 6. Proportional Failures And Flat Control Flow

Keep failures proportional:

- handle common operational failures clearly
- fail fast on broken invariants, invalid state, and failed commands
- do not bury the happy path under code for events that should not happen

DON'T bury the valid path in nested conditionals:

```ts
if (config) {
  if (config.enabled) {
    if (server.ready) {
      return run(config)
    }
  }
}
return undefined
```

DO reject invalid conditions first and leave the valid path flat:

```ts
if (!config) return
if (!config.enabled) return
assert(server.ready)
return run(config)
```

## 7. Deep Modules, Not Helper Shrapnel

DON'T create shallow helpers that force readers to reconstruct one operation:

```ts
prepareUpdate()
doUpdate()
finishUpdate()
```

DO keep tightly related simple code together, or extract one deep operation whose interface hides real complexity:

```ts
await cli.installExactVersion(version)
```

## 8. Encapsulation And State Ownership

DON'T ask for owned state and mutate it elsewhere:

```ts
if (session.status() === 'pending') {
  session.messages().push(message)
  session.setStatus('active')
}
```

DO tell the owner the domain operation:

```ts
session.promote(message)
```

## 9. Domain Core And Infrastructure Boundaries

DON'T leak infrastructure into domain decisions:

```ts
function promote(message: Message) {
  spawn("wsl.exe", ...)
  database.insert(message)
}
```

DO keep domain decisions in the core and IO in ports, adapters, or the imperative shell:

```ts
const event = session.promote(message)
await sessionStore.append(event)
```

Let the kind of dependency decide the seam:

- in-process computation and in-memory state: no port; test the module directly through its interface
- local dependencies with a real stand-in, such as an in-memory filesystem: use the stand-in in tests; the seam stays internal
- remote services you own: define a port at the seam, with a network adapter for production and an in-memory adapter for tests
- third-party services you do not control: inject them through a port and give tests a fake adapter

## 10. Tests At Stable Boundaries

The interface is the test surface: callers and tests cross the same seam.

Add a test only when it protects meaningful behavior or catches a plausible regression, and be able to name the failure it catches. Prefer extending readable tests at a stable use-case boundary; focused unit tests are useful for substantive logic. Trivial wrappers, implementation-mirroring assertions, and elaborate mock scaffolding do not earn coverage.

- keep setup small and name the scenario and its expected outcome
- assert observable outcomes through the interface, never internal state
- a test that must change when the implementation changes but the behavior does not is testing past the interface
- replace, don't layer: once tests at a deepened module's interface cover the behavior, delete the old unit tests of the shallow pieces it absorbed

DON'T test the implementation sentence by sentence:

```ts
expect(serverIdFor('Debian')).toBe('wsl:Debian')
expect(shouldRestart({ available: false })).toBe(true)
```

DO test the stable use-case boundary and observable order:

```ts
await controller.update('Debian')
expect(events).toEqual(['stop', 'install', 'verify', 'start'])
```

## 11. Decisions Live Outside The Code

Code states what the system does; it stays the source of truth for that. The reason behind a choice goes in a short decision record, never in code comments.

Record a decision only when all three hold:

- it is hard to reverse: changing your mind later has a meaningful cost
- it is surprising without context: a reader would wonder why it was done this way
- it is the result of a real trade-off: there were genuine alternatives and one was picked for specific reasons

If any of the three is missing, write nothing. Records follow `docs/adr/template.md`: context and constraints, separating what the brief imposes from what we chose, then the decision, alternatives, consequences and verification. A record may cover one decision or a whole area with one short sub-decision per section; list rejected alternatives only when the rejection is not obvious. Records describe the current state: when the code moves on, rewrite the record instead of appending history or adding a record that patches another.

DON'T explain a deliberate choice in a comment next to the code:

```ts
// RK4 drifts energy over long runs, so we integrate with a symplectic scheme
const next = leapfrog(state, step)
```

DO keep the code plain and record the trade-off once:

```md
### Symplectic integration

Orbits must close after many periods. RK4 drifted energy in long runs, so we integrate with a symplectic scheme and accept a fixed step.
```

## Completion Standard

Refactor what the change touches and take obvious adjacent improvements when the benefit is clear. Update affected callers together; keep unrelated redesigns separate.

Finish with a simplification pass. The result should feel boring, obvious, typed, cohesive, and native to the codebase.

The combined style is: **happy-path-first, use-case-oriented design with deep modules, type-driven invariants, boundary isolation, and evidence-driven complexity.**
