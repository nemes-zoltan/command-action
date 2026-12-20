import ContextBase from "./context.ts"
import ActionFailure from "./errors.ts"
import { hooksOf } from "./hooks.ts"
import type { ActionClass, ActionTypes, Awaitable, Context, ContextOf, InputOf } from "./types.ts"

abstract class Action<In extends object = object, Out extends object = object> {
  public readonly context: Context<In, Out>

  declare public readonly "~types"?: ActionTypes<In, Out>

  public constructor(context: Context<In, Out>) {
    this.context = context
  }

  public abstract run(): Awaitable<void>

  public rollback(): Awaitable<void> {}

  public static async run<T extends Action<object, object>>(
    this: ActionClass<T>,
    input: InputOf<T>,
  ): Promise<ContextOf<T>> {
    const instance = new this(ContextBase.build(input as object) as never)
    await instance.execute()
    return instance.context as unknown as ContextOf<T>
  }

  protected async execute(): Promise<void> {
    try {
      for (const hook of hooksOf(this, "before")) await hook.call(this)
      await this.run()
      for (const hook of hooksOf(this, "after")) await hook.call(this)
      this.context.called(this)
    } catch (e) {
      await this.context.rollback()
      if (!(e instanceof ActionFailure && e.context === (this.context as object))) throw e
    }
  }
}

export default Action
