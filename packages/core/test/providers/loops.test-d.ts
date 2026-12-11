import { expectTypeOf, it } from "vitest"

import type { AuthConfig } from "../../src/index.js"
import Loops from "../../src/providers/loops.js"

it("accepts Loops in an Auth.js provider list", () => {
  expectTypeOf(Loops({ apiKey: "test", transactionalId: "test" })).toExtend<
    AuthConfig["providers"][number]
  >()
})
