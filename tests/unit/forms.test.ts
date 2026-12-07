import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEmission, parseRecording, parseContact, parseSupport, parseIntervenant, isIsoDate } from "../../src/lib/admin/forms.ts";

// Données fictives, distinctes des contenus réels du site.
const form = (entries: [string, string][]) => {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
};

test("émission : titre obligatoire, rôle exigé pour chaque intervenant", () => {
  const known = new Set(["p-fictif"]);
  const bad = parseEmission(form([["title", ""], ["participantId", "p-fictif"], ["participantRole", ""]]), known);
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.ok(bad.errors.title);
    assert.ok(bad.errors.participants);
  }
  const good = parseEmission(
    form([["title", "Émission fictive"], ["participantId", "p-fictif"], ["participantRole", "Animateur"], ["participantId", "p-fictif"], ["participantRole", "Animateur"]]),
    known,
  );
  assert.ok(good.ok);
  if (good.ok) {
    assert.deepEqual(good.data.participants, [{ participantId: "p-fictif", role: "Animateur" }]);
    assert.equal(good.data.description, undefined, "aucun texte inventé quand le champ est vide");
  }
});

test("émission : une image ne peut venir que du stockage du site", () => {
  const r = parseEmission(form([["title", "X"], ["coverSrc", "https://exemple.test/a.jpg"]]), new Set());
  assert.equal(r.ok, false);
  const ok = parseEmission(form([["title", "X"], ["coverSrc", "/images/emissions/al-fatawa.jpg"], ["coverWidth", "515"], ["coverHeight", "388"]]), new Set());
  assert.ok(ok.ok);
});

test("intervenant : seul le nom est obligatoire", () => {
  assert.ok(parseIntervenant(form([["name", "Personne Fictive"]])).ok);
  assert.equal(parseIntervenant(form([["name", " "]])).ok, false);
});

test("enregistrement : date réelle, émission existante, audio du stockage", () => {
  const known = { emissionIds: new Set(["e1"]), participantIds: new Set(["p1"]) };
  assert.equal(isIsoDate("2026-02-30"), false);
  assert.ok(isIsoDate("2026-12-04"));
  const bad = parseRecording(form([["title", "T"], ["emissionId", "e2"], ["broadcastDate", "2026-02-30"], ["audioSrc", "/media/audio/x.mp3"]]), known);
  assert.equal(bad.ok, false);
  const good = parseRecording(
    form([
      ["title", "Enregistrement fictif"],
      ["emissionId", "e1"],
      ["broadcastDate", "2026-12-01"],
      ["participantIds", "p1"],
      ["topics", "Thème A, Thème B, Thème A"],
      ["audioSrc", "/media/audio/0b5c0b0e-1111-4222-8333-944455556666.mp3"],
      ["audioDuration", "61.4"],
    ]),
    known,
  );
  assert.ok(good.ok);
  if (good.ok) {
    assert.deepEqual(good.data.topics, ["Thème A", "Thème B"]);
    assert.equal(good.data.audio?.durationSeconds, 61);
  }
});

test("contact : liens et numéros vérifiés", () => {
  const bad = parseContact(form([["phone", "abc"], ["email", "pas-une-adresse"], ["telegramUrl", "https://exemple.test/x"], ["facebookUrl", "http://facebook.com/x"]]));
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.deepEqual(Object.keys(bad.errors).sort(), ["email", "facebookUrl", "phone", "telegramUrl"]);
  const good = parseContact(form([["phone", "+221 70 000 00 00"], ["email", "contact@exemple.test"], ["telegramUrl", "https://t.me/exemple"]]));
  assert.ok(good.ok);
  if (good.ok) assert.equal(good.data.addressVisible, false);
});

test("soutien : chaque numéro a au moins un opérateur", () => {
  const bad = parseSupport(form([["donationNumber", "70 000 00 00"]]));
  assert.equal(bad.ok, false);
  const good = parseSupport(form([["donationNumber", "70 000 00 00"], ["donationWave0", "on"], ["instructions", "Étape 1\n\nÉtape 2"]]));
  assert.ok(good.ok);
  if (good.ok) {
    assert.deepEqual(good.data.numbers, [{ number: "70 000 00 00", wave: true, orangeMoney: false }]);
    assert.deepEqual(good.data.instructions, ["Étape 1", "Étape 2"]);
  }
});
