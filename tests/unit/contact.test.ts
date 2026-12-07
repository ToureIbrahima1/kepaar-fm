import { test } from "node:test";
import assert from "node:assert/strict";
import { whatsappHref, telHref, isHttpsUrlOn, FACEBOOK_HOSTS, TELEGRAM_HOSTS } from "../../src/lib/domain/contact.ts";

test("liens téléphone et WhatsApp au format international", () => {
  assert.equal(whatsappHref("+221 77 114 52 65"), "https://wa.me/221771145265");
  assert.equal(whatsappHref("77 114 52 65"), "https://wa.me/221771145265");
  assert.equal(telHref("+221 77 114 52 65"), "tel:+221771145265");
});

test("seules les adresses https des réseaux attendus sont acceptées", () => {
  assert.ok(isHttpsUrlOn("https://t.me/kepaarfm", TELEGRAM_HOSTS));
  assert.ok(isHttpsUrlOn("https://www.facebook.com/profile.php?id=1", FACEBOOK_HOSTS));
  assert.equal(isHttpsUrlOn("http://t.me/kepaarfm", TELEGRAM_HOSTS), false);
  assert.equal(isHttpsUrlOn("https://t.me.exemple.test/x", TELEGRAM_HOSTS), false);
  assert.equal(isHttpsUrlOn("javascript:alert(1)", FACEBOOK_HOSTS), false);
});
