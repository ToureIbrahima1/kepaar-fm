import { test } from "node:test";
import assert from "node:assert/strict";
import { can, areasFor, isRole, ROLES } from "../../src/lib/admin/permissions.ts";

test("l'administrateur a tous les droits sur les contenus et les comptes", () => {
  for (const area of ["emission", "intervenant", "enregistrement"] as const)
    for (const action of ["lire", "brouillon", "publier", "supprimer"] as const) assert.ok(can("administrateur", area, action));
  assert.ok(can("administrateur", "comptes", "brouillon"));
  assert.ok(can("administrateur", "sauvegardes", "lire"));
});

test("le contributeur prépare des brouillons mais ne publie ni ne supprime", () => {
  assert.ok(can("contributeur", "emission", "brouillon"));
  assert.ok(can("contributeur", "enregistrement", "lire"));
  assert.equal(can("contributeur", "emission", "publier"), false);
  assert.equal(can("contributeur", "intervenant", "supprimer"), false);
  assert.equal(can("contributeur", "soutien", "lire"), false);
  assert.equal(can("contributeur", "comptes", "lire"), false);
});

test("l'éditeur publie mais ne gère ni les comptes, ni le soutien, ni les contacts", () => {
  assert.ok(can("editeur", "emission", "publier"));
  assert.ok(can("editeur", "enregistrement", "supprimer"));
  assert.equal(can("editeur", "comptes", "lire"), false);
  assert.equal(can("editeur", "soutien", "brouillon"), false);
  assert.equal(can("editeur", "contact", "brouillon"), false);
});

test("les responsables du soutien et des contacts sont limités à leur rubrique", () => {
  assert.deepEqual(areasFor("soutien"), ["soutien"]);
  assert.deepEqual(areasFor("contacts"), ["contact"]);
  assert.ok(can("soutien", "soutien", "publier"));
  assert.equal(can("soutien", "contact", "lire"), false);
  assert.equal(can("contacts", "emission", "lire"), false);
});

test("rôles inconnus refusés", () => {
  assert.equal(isRole("superadmin"), false);
  assert.equal(ROLES.every((r) => isRole(r)), true);
});
