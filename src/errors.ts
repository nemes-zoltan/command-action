import type ContextBase from "./context.ts"

class ActionFailure extends Error {
  public readonly context: ContextBase

  public constructor(context: ContextBase) {
    super(context.error ?? "Action failed")
    this.name = "ActionFailure"
    this.context = context
  }
}

export default ActionFailure
