import assert from "node:assert/strict"
import { test } from "node:test"
import { Action, ActionFailure, ContextBase } from "../src/index.ts"

type User = { id: number; email: string }

class CreateUser extends Action<{ email: string }, { user: User }> {
  public run() {
    if (!this.context.email.includes("@")) {
      this.context.fail({ error: "invalid email" })
    }
    this.context.user = { id: 1, email: this.context.email }
  }
}

class Explodes extends Action {
  public run() {
    throw new Error("db down")
  }
}

test("success: returns context with output", async () => {
  const result = await CreateUser.run({ email: "a@b.c" })
  assert.equal(result.success, true)
  assert.equal(result.failure, false)
  assert.deepEqual(result.user, { id: 1, email: "a@b.c" })
})

test("fail(): run() returns a failed context instead of throwing", async () => {
  const result = await CreateUser.run({ email: "nope" })
  assert.equal(result.success, false)
  assert.equal(result.failure, true)
  assert.equal(result.error, "invalid email")
  assert.equal(result.user, undefined)
})

test("a failure of another context is rethrown", async () => {
  class FailsOther extends Action {
    public run() {
      ContextBase.build({}).fail({ error: "other" })
    }
  }
  await assert.rejects(FailsOther.run({}), (e: unknown) => {
    assert.ok(e instanceof ActionFailure)
    assert.equal(e.message, "other")
    return true
  })
})

test("unexpected errors are not swallowed", async () => {
  await assert.rejects(Explodes.run({}), /db down/)
})

async function typeChecks() {
  // @ts-expect-error  missing email
  await CreateUser.run({})
  // @ts-expect-error  wrong type
  await CreateUser.run({ email: 1 })
  // @ts-expect-error  abstract base cannot be run
  await Action.run({})
  const r = await CreateUser.run({ email: "x" })
  // @ts-expect-error  output fields are optional on the context
  const _u: User = r.user
}
void typeChecks
