import ActionFailure from "./errors.ts"
import type { Rollbackable } from "./types.ts"

class ContextBase {
  public error?: string
  #failure = false
  #called: Rollbackable[] = []
  #rolledBack = false

  public get success(): boolean {
    return !this.#failure
  }

  public get failure(): boolean {
    return this.#failure
  }

  public fail(data?: Record<string, unknown>): never {
    if (data) Object.assign(this, data)
    this.#failure = true
    throw new ActionFailure(this)
  }

  public called(action: Rollbackable): void {
    this.#called.push(action)
  }

  public async rollback(): Promise<boolean> {
    if (this.#rolledBack) return false
    this.#rolledBack = true
    for (const action of [...this.#called].reverse()) {
      await action.rollback()
    }
    return true
  }

  public static build<C extends object>(input: C | ContextBase = {} as C): ContextBase & C {
    if (input instanceof ContextBase) return input as ContextBase & C
    return Object.assign(new ContextBase(), input)
  }
}

export default ContextBase
