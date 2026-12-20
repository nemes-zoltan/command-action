import type ContextBase from "./context.ts"

export type Awaitable<T> = T | Promise<T>

export type Rollbackable = { rollback(): Awaitable<void> }

export type FailData<In, Out> = { error?: string } & Partial<In & Out>

export type Context<In, Out> = Omit<ContextBase, "fail"> & {
  fail(data?: FailData<In, Out>): never
} & In &
  Partial<Out>

export type ActionTypes<In, Out> = { in: In; out: Out }

export type ActionClass<T> = new (context: never) => T

type TypesOf<T> = T extends { readonly "~types"?: infer X } ? NonNullable<X> : never
export type InputOf<T> = TypesOf<T> extends { in: infer In } ? In : never
export type OutputOf<T> = TypesOf<T> extends { out: infer Out } ? Out : never
export type ContextOf<T> = Context<InputOf<T>, OutputOf<T>>
