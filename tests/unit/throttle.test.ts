import { test } from "node:test";
import assert from "node:assert/strict";
import { registerFailure, isLocked, EMAIL_RULE } from "../../src/lib/admin/throttle.ts";

test("blocage après 5 échecs, levé après le délai", () => {
  let state = null;
  const t0 = 1_000_000;
  for (let i = 0; i < 4; i++) state = registerFailure(state, t0 + i, EMAIL_RULE);
  assert.equal(isLocked(state, t0 + 10), false);
  state = registerFailure(state, t0 + 5, EMAIL_RULE);
  assert.ok(isLocked(state, t0 + 6));
  assert.equal(isLocked(state, t0 + 5 + EMAIL_RULE.lockMs + 1), false);
});

test("la fenêtre repart à zéro après 15 minutes", () => {
  const t0 = 0;
  let state = registerFailure(null, t0, EMAIL_RULE);
  state = registerFailure(state, t0 + EMAIL_RULE.windowMs + 1, EMAIL_RULE);
  assert.equal(state.failures, 1);
});
