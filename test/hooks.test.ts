import assert from "node:assert/strict"
import { test } from "node:test"
import { Action, After, Before } from "../src/index.ts"

type Log = { log: string[] }

class Base extends Action<Log> {
  @Before
  public baseBefore() {
    this.context.log.push("base before")
  }

  @After
  public baseAfter() {
    this.context.log.push("base after")
  }

  public run() {
    this.context.log.push("base run")
  }
}

class Child extends Base {
  @Before
  public first() {
    this.context.log.push("before 1")
  }

  @Before
  public async second() {
    this.context.log.push("before 2")
  }

  @After
  public third() {
    this.context.log.push("after 1")
  }

  @After
  public async fourth() {
    this.context.log.push("after 2")
  }

  public run() {
    this.context.log.push("run")
  }
}

class StopsInBefore extends Action<Log> {
  @Before
  public check() {
    this.context.log.push("before")
    this.context.fail({ error: "stopped" })
  }

  @After
  public never() {
    this.context.log.push("after")
  }

  public run() {
    this.context.log.push("run")
  }
}

class Overrides extends Base {
  public baseBefore() {
    this.context.log.push("overridden, no longer a hook")
  }
}

test("multiple @Before/@After run in declaration order, parent hooks first", async () => {
  const result = await Child.run({ log: [] })
  assert.equal(result.success, true)
  assert.deepEqual(result.log, [
    "base before",
    "before 1",
    "before 2",
    "run",
    "base after",
    "after 1",
    "after 2",
  ])
})

test("fail() in a @Before hook stops run and @After hooks", async () => {
  const result = await StopsInBefore.run({ log: [] })
  assert.equal(result.failure, true)
  assert.equal(result.error, "stopped")
  assert.deepEqual(result.log, ["before"])
})

test("an override without the decorator is not a hook", async () => {
  const result = await Overrides.run({ log: [] })
  assert.deepEqual(result.log, ["base run", "base after"])
})

test("hooks do not leak between unrelated classes", async () => {
  class Plain extends Action<Log> {
    public run() {
      this.context.log.push("plain run")
    }
  }
  const result = await Plain.run({ log: [] })
  assert.deepEqual(result.log, ["plain run"])
})
