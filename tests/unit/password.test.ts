import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  passwordProblem,
  newToken,
  tokenHash,
  fromBase64Url,
  toBase64Url,
  DUMMY_HASH,
} from "../../src/lib/admin/password.ts";

// Données de test fictives, sans lien avec un compte réel.
const FICTIF = "essai-fictif-" + "x".repeat(4) + "-123";

test("une empreinte vérifie le bon mot de passe et refuse les autres", async () => {
  const stored = await hashPassword(FICTIF, 1000);
  assert.match(stored, /^pbkdf2-sha256\$1000\$/);
  assert.ok(await verifyPassword(FICTIF, stored));
  assert.equal(await verifyPassword(FICTIF + "!", stored), false);
  assert.equal(await verifyPassword(FICTIF, null), false);
  assert.equal(await verifyPassword(FICTIF, "n-importe-quoi"), false);
});

test("deux empreintes du même mot de passe diffèrent (sel aléatoire)", async () => {
  assert.notEqual(await hashPassword(FICTIF, 1000), await hashPassword(FICTIF, 1000));
});

test("l'empreinte factice est bien formée et ne vérifie rien", async () => {
  assert.equal(await verifyPassword("", DUMMY_HASH), false);
});

test("règles du mot de passe", () => {
  assert.ok(passwordProblem("court"));
  assert.ok(passwordProblem("aaaaaaaaaaaaaaaa"));
  assert.ok(passwordProblem("prenom.nom-2026-xyz", "prenom.nom@exemple.test"));
  assert.equal(passwordProblem("une phrase de passe assez longue"), null);
});

test("jetons aléatoires et empreinte SHA-256", async () => {
  const a = newToken();
  assert.notEqual(a, newToken());
  assert.equal(fromBase64Url(a).length, 32);
  assert.match(await tokenHash(a), /^[0-9a-f]{64}$/);
  assert.equal(await tokenHash("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.deepEqual(fromBase64Url(toBase64Url(new Uint8Array([0, 255, 128]))), new Uint8Array([0, 255, 128]));
});
