import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchPage, isPublicAddress, parsePublicUrl } from "./safe-fetch.ts";

test("only allows public addresses", () => {
  for (const address of [
    "127.0.0.1",
    "10.1.2.3",
    "172.20.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "255.255.255.255",
    "::1",
    "::ffff:127.0.0.1",
    "fd00::1",
    "fe80::1",
    "2002:7f00:1::",
    "localhost",
  ]) {
    assert.equal(isPublicAddress(address), false, address);
  }
  assert.equal(isPublicAddress("93.184.216.34"), true);
  assert.equal(isPublicAddress("2606:2800:220:1::1"), true);
});

test("only accepts plain web links", () => {
  for (const url of [
    "file:///etc/passwd",
    "javascript:alert(1)",
    "http://example.com:5432/",
    "https://user:pass@example.com/",
    "not a link",
  ]) {
    assert.equal(parsePublicUrl(url), null, url);
  }
  assert.equal(
    parsePublicUrl("https://example.com/a?b=1#c")?.href,
    "https://example.com/a?b=1",
  );
});

test("refuses to fetch local addresses", async () => {
  for (const url of [
    "http://127.0.0.1/",
    "http://2130706433/",
    "http://0x7f.1/",
    "http://[::1]/",
    "http://localhost/",
  ]) {
    assert.equal(await fetchPage(url), null, url);
  }
});
