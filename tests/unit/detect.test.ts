import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detectAudio, detectImage, imageDimensions } from "../../src/lib/media/detect.ts";

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

test("les affiches officielles sont reconnues avec leurs dimensions réelles (lecture seule)", () => {
  const cases: [string, number, number][] = [
    ["public/images/emissions/al-fatawa.jpg", 515, 388],
    ["public/images/emissions/espaces-feminins.jpg", 206, 206],
    ["public/images/logo-kepaar-fm.jpg", 782, 452],
  ];
  for (const [path, width, height] of cases) {
    const b = new Uint8Array(readFileSync(path));
    assert.equal(detectImage(b)?.mime, "image/jpeg");
    assert.deepEqual(imageDimensions(b), { width, height });
  }
});

test("PNG : type et dimensions", () => {
  const png = bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13], "IHDR", [0, 0, 1, 0, 0, 0, 0, 200]);
  assert.equal(detectImage(png)?.ext, "png");
  assert.deepEqual(imageDimensions(png), { width: 256, height: 200 });
});

test("formats audio reconnus par leurs premiers octets", () => {
  assert.equal(detectAudio(bytes("ID3", [3, 0, 0, 0, 0, 0, 0, 0, 0]))?.ext, "mp3");
  assert.equal(detectAudio(bytes([0, 0, 0, 0x20], "ftypM4A ", [0, 0, 0, 0]))?.ext, "m4a");
  assert.equal(detectAudio(bytes("OggS", [0, 2, 0, 0, 0, 0, 0, 0]))?.ext, "ogg");
  assert.equal(detectAudio(bytes("RIFF", [0, 0, 0, 0], "WAVE"))?.ext, "wav");
  assert.equal(detectAudio(bytes("fLaC", [0, 0, 0, 0, 0, 0, 0, 0]))?.ext, "flac");
  assert.equal(detectAudio(bytes([0xff, 0xfb, 0x90, 0x64, 0, 0, 0, 0, 0, 0, 0, 0]))?.ext, "mp3");
});

test("fichiers refusés : texte, exécutable, image déguisée en audio", () => {
  assert.equal(detectAudio(bytes("<html><body>")), null);
  assert.equal(detectAudio(bytes("MZ", [0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0])), null);
  assert.equal(detectAudio(bytes([0xff, 0xd8, 0xff, 0xe0, 0, 0x10], "JFIF", [0, 1])), null);
  assert.equal(detectImage(bytes("GIF89a")), null);
});
