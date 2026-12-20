// Run: npx tsx temp.ts
// Watch the ORDER of the logs: decorators run when the class is defined,
// before any instance exists. The wrappers they return run later, on every call.

console.log("1. file starts running\n")

// ---------------------------------------------------------------------------
// CLASS DECORATOR
// Receives the class itself. Can return a new class to replace it.
// ---------------------------------------------------------------------------
function logClass<T extends new (...args: any[]) => object>(
  Target: T,
  context: ClassDecoratorContext,
) {
  console.log(`[class decorator] applied to class "${String(context.name)}"`)

  return class extends Target {
    constructor(...args: any[]) {
      console.log(`[class decorator] creating a new ${String(context.name)}`)
      super(...args)
    }
  }
}

// ---------------------------------------------------------------------------
// METHOD DECORATOR
// Receives the method function + a context object. Can return a replacement.
// ---------------------------------------------------------------------------
function logMethod(method: (...args: any[]) => any, context: ClassMethodDecoratorContext) {
  console.log(`[method decorator] applied to method "${String(context.name)}"`, {
    kind: context.kind,
    static: context.static,
    private: context.private,
  })

  return function (this: any, ...args: any[]) {
    console.log(`  -> calling ${String(context.name)}(${args.join(", ")}) on`, this)
    const result = method.apply(this, args)
    console.log(`  <- ${String(context.name)} returned`, result)
    return result
  }
}

// ---------------------------------------------------------------------------
// MARKER DECORATOR (what @Before does in command-action)
// Does not wrap anything, just tags the function so someone can find it later.
// ---------------------------------------------------------------------------
const MARK = Symbol("mark")

function mark(method: Function, context: ClassMethodDecoratorContext) {
  console.log(`[mark decorator] tagging "${String(context.name)}"`)
  Object.defineProperty(method, MARK, { value: true })
}

// ---------------------------------------------------------------------------
// USING THEM
// ---------------------------------------------------------------------------
console.log("2. about to define the class\n")

@logClass
class Calculator {
  public name = "calc"

  @logMethod
  public add(a: number, b: number) {
    return a + b
  }

  @mark
  public markedOne() {
    console.log(`  markedOne ran, this.name = ${this.name}`)
  }

  @mark
  public markedTwo() {
    console.log(`  markedTwo ran, this.name = ${this.name}`)
  }

  public notMarked() {}
}

console.log("\n3. class is defined, no instance yet\n")

const calc = new Calculator()

console.log("\n4. instance created, now calling add twice\n")

calc.add(1, 2)
calc.add(5, 5)

console.log("\n5. finding and running the marked methods (like execute() does)\n")

const proto = Object.getPrototypeOf(Object.getPrototypeOf(calc)) // skip the logClass wrapper
for (const key of Object.getOwnPropertyNames(proto)) {
  const value = (proto as any)[key]
  if (typeof value === "function" && value[MARK]) {
    console.log(`found marked method "${key}", calling it with this = calc`)
    value.call(calc)
  }
}

// ---------------------------------------------------------------------------
// REGULAR FUNCTION
// `@logFn function add() {}` is a SyntaxError: decorators only work on classes
// and class members. The equivalent is a plain wrapper (higher-order function),
// which is exactly what a decorator is under the hood.
// ---------------------------------------------------------------------------
console.log("\n6. regular function: no @ allowed, wrap it by hand instead\n")

function logFn<A extends any[], R>(fn: (...args: A) => R) {
  return (...args: A): R => {
    console.log(`  -> calling ${fn.name}(${args.join(", ")})`)
    const result = fn(...args)
    console.log(`  <- ${fn.name} returned`, result)
    return result
  }
}

function multiply(a: number, b: number) {
  return a * b
}

const loggedMultiply = logFn(multiply)
loggedMultiply(3, 4)

console.log("\n7. done")
