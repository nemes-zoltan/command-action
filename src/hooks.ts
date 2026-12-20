import type { Awaitable } from "./types.ts"

type HookKind = "before" | "after"
type HookMethod = (this: object) => Awaitable<void>

const HOOK = Symbol("command-action.hook")
const cache = new WeakMap<object, Record<HookKind, string[]>>()

function mark(kind: HookKind, method: unknown): void {
  if (typeof method !== "function") throw new TypeError(`@${kind} can only decorate methods`)
  Object.defineProperty(method, HOOK, { value: kind })
}

function decorate(kind: HookKind, args: unknown[]): void {
  const [target, second, descriptor] = args
  if (typeof second === "object" && second !== null) {
    mark(kind, target)
    return
  }
  mark(kind, (descriptor as PropertyDescriptor | undefined)?.value)
}

export function Before<This, V extends (this: This) => Awaitable<void>>(
  value: V,
  context: ClassMethodDecoratorContext<This, V>,
): void
export function Before(target: object, key: string | symbol, descriptor: PropertyDescriptor): void
export function Before(...args: unknown[]): void {
  decorate("before", args)
}

export function After<This, V extends (this: This) => Awaitable<void>>(
  value: V,
  context: ClassMethodDecoratorContext<This, V>,
): void
export function After(target: object, key: string | symbol, descriptor: PropertyDescriptor): void
export function After(...args: unknown[]): void {
  decorate("after", args)
}

export function hooksOf(instance: object, kind: HookKind): HookMethod[] {
  const proto = Object.getPrototypeOf(instance) as object
  let hooks = cache.get(proto)
  if (!hooks) {
    hooks = collect(proto)
    cache.set(proto, hooks)
  }
  const record = instance as Record<string, HookMethod>
  return hooks[kind].map((name) => record[name] as HookMethod)
}

function collect(proto: object): Record<HookKind, string[]> {
  const seen = new Set<string>()
  const levels: Record<HookKind, string[]>[] = []
  for (let p: object | null = proto; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
    const level: Record<HookKind, string[]> = { before: [], after: [] }
    for (const name of Object.getOwnPropertyNames(p)) {
      if (name === "constructor" || seen.has(name)) continue
      seen.add(name)
      const kind = (Object.getOwnPropertyDescriptor(p, name)?.value as { [HOOK]?: HookKind })?.[
        HOOK
      ]
      if (kind) level[kind].push(name)
    }
    levels.unshift(level)
  }
  return {
    before: levels.flatMap((l) => l.before),
    after: levels.flatMap((l) => l.after),
  }
}
