import { test } from "node:test";
import assert from "node:assert/strict";
import { isMediaKey, toAdminMediaSrc, withAdminMedia } from "../../src/lib/media/paths.ts";

const KEY = "images/0f8fad5b-d9cb-469f-a165-70867728950e.jpg";

test("les clés de fichiers acceptées sont strictes", () => {
  assert.ok(isMediaKey(KEY));
  assert.ok(isMediaKey("audio/0f8fad5b-d9cb-469f-a165-70867728950e.mp3"));
  for (const bad of ["../secret", "images/x.jpg", `${KEY}/..`, `images/../${KEY}`, "images/0f8fad5b-d9cb-469f-a165-70867728950e.svg", "autre/0f8fad5b-d9cb-469f-a165-70867728950e.jpg"])
    assert.equal(isMediaKey(bad), false, bad);
});

test("l'administration lit les fichiers par l'adresse protégée", () => {
  assert.equal(toAdminMediaSrc(`/media/${KEY}`), `/admin/media/${KEY}`);
  assert.equal(toAdminMediaSrc("/images/emissions/al-fatawa.jpg"), "/images/emissions/al-fatawa.jpg");
  assert.equal(toAdminMediaSrc("https://exemple.invalid/media/x"), "https://exemple.invalid/media/x");
});

test("withAdminMedia réécrit toutes les adresses d'un contenu sans le modifier", () => {
  const original = { title: "/media/ dans un texte", poster: { src: `/media/${KEY}`, width: 10 }, list: [`/media/${KEY}`, 3, null] };
  const copy = withAdminMedia(original);
  assert.deepEqual(copy, { title: "/media/ dans un texte", poster: { src: `/admin/media/${KEY}`, width: 10 }, list: [`/admin/media/${KEY}`, 3, null] });
  assert.equal(original.poster.src, `/media/${KEY}`);
});
