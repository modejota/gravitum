export class OrbitClock {
  #time = 0
  #shown = 0
  readonly #listeners = new Set<() => void>()

  readonly #duration: number

  constructor(duration: number) {
    this.#duration = duration
  }

  get time() {
    return this.#time
  }

  advance(seconds: number) {
    this.#time = (this.#time + seconds) % this.#duration

    if (Math.abs(this.#time - this.#shown) >= this.#duration / 200) this.#publish()
  }

  seek(time: number) {
    this.#time = Math.min(Math.max(time, 0), this.#duration)
    this.#publish()
  }

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)

    return () => {
      this.#listeners.delete(listener)
    }
  }

  snapshot = () => this.#shown

  #publish() {
    this.#shown = this.#time

    for (const listener of this.#listeners) listener()
  }
}
