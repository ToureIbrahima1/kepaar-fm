import { test } from "node:test";
import assert from "node:assert/strict";
import { base64ToHex, hexToBase64, sha256Hex, signV4 } from "../../services/sauvegarde/src/s3.ts";

// Exemples publiés dans la documentation AWS « Signature Version 4 — Authenticating
// Requests (AWS Signature Version 4) — Examples » (identifiants d'exemple, non secrets).
const AWS_EXAMPLE = {
  accessKeyId: "AKIAIOSFODNN7EXAMPLE",
  secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
  region: "us-east-1",
};
const EMPTY_SHA = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

test("signature SigV4 conforme à l'exemple officiel AWS (GET Object)", async () => {
  const { signature } = await signV4({
    ...AWS_EXAMPLE,
    method: "GET",
    url: "https://examplebucket.s3.amazonaws.com/test.txt",
    headers: { range: "bytes=0-9", "x-amz-content-sha256": EMPTY_SHA, "x-amz-date": "20130524T000000Z" },
  });
  assert.equal(signature, "f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41");
});

test("signature SigV4 conforme à l'exemple officiel AWS (PUT Object)", async () => {
  const payload = "Welcome to Amazon S3.";
  const payloadHash = await sha256Hex(payload);
  assert.equal(payloadHash, "44ce7dd67c959e0d3524ffac1771dfbba87d2b6b4b4e99e42034a8b803f8b072");
  const { signature } = await signV4({
    ...AWS_EXAMPLE,
    method: "PUT",
    url: "https://examplebucket.s3.amazonaws.com/test$file.text",
    headers: {
      date: "Fri, 24 May 2013 00:00:00 GMT",
      "x-amz-date": "20130524T000000Z",
      "x-amz-storage-class": "REDUCED_REDUNDANCY",
      "x-amz-content-sha256": payloadHash,
    },
  });
  assert.equal(signature, "98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd");
});

test("conversion d'empreinte hexadécimale ↔ base64 (en-tête x-amz-checksum-sha256)", () => {
  assert.equal(hexToBase64(EMPTY_SHA), "47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=");
  assert.equal(base64ToHex("47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU="), EMPTY_SHA);
});
