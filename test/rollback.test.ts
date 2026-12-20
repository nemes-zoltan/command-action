import assert from "node:assert/strict"
import { test } from "node:test"
import { Action } from "../src/index.ts"

type Log = { log: string[] }

class StepA extends Action<Log> {
  public run() {
    this.context.log.push("run A")
  }

  public rollback() {
    this.context.log.push("rollback A")
  }
}

class StepB extends Action<Log> {
  public async run() {
    this.context.log.push("run B")
  }

  public async rollback() {
    this.context.log.push("rollback B")
  }
}

class FailingStep extends Action<Log> {
  public run() {
    this.context.log.push("run Fail")
    this.context.fail({ error: "nope" })
  }

  public rollback() {
    this.context.log.push("rollback Fail")
  }
}

class ExplodingStep extends Action<Log> {
  public run() {
    throw new Error("db down")
  }
}

class Steps extends Action<Log> {
  public async run() {
    await StepA.run(this.context)
    await StepB.run(this.context)
    await FailingStep.run(this.context)
  }
}

test("on fail(), previously called actions roll back in reverse order", async () => {
  const result = await Steps.run({ log: [] })
  assert.equal(result.failure, true)
  assert.equal(result.error, "nope")
  assert.deepEqual(result.log, ["run A", "run B", "run Fail", "rollback B", "rollback A"])
})

test("the failing action itself is not rolled back", async () => {
  const result = await Steps.run({ log: [] })
  assert.ok(!result.log.includes("rollback Fail"))
})

test("unexpected errors also trigger rollback before being rethrown", async () => {
  const context = { log: [] as string[] }
  class Exploding extends Action<Log> {
    public async run() {
      await StepA.run(this.context)
      await ExplodingStep.run(this.context)
    }
  }
  await assert.rejects(Exploding.run(context), /db down/)
  assert.deepEqual(context.log, ["run A", "rollback A"])
})

test("rollback runs only once per context", async () => {
  const result = await Steps.run({ log: [] })
  assert.equal(await result.rollback(), false)
  assert.equal(result.log.filter((l) => l.startsWith("rollback")).length, 2)
})

test("manual rollback of a successful context", async () => {
  class TwoSteps extends Action<Log> {
    public async run() {
      await StepA.run(this.context)
      await StepB.run(this.context)
    }
  }
  const result = await TwoSteps.run({ log: [] })
  assert.equal(result.success, true)
  assert.equal(await result.rollback(), true)
  assert.deepEqual(result.log.slice(-2), ["rollback B", "rollback A"])
})
