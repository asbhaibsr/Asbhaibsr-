"use strict";
// Copyright by - @asbhaibsr
// v54: asli IP (naqli X-Forwarded-For se limit nahi bachti), Cloudflare Worker ke peeche sahi visitor IP
const test = require("node:test");
const assert = require("node:assert/strict");
const { pickIp } = require("../src/security");

test("IP: Koyeb ka aakhri hop pakka, Cloudflare ho to ek pehle wala, private hop hata", () => {
  assert.equal(pickIp("9.9.9.9, 49.36.1.2", "10.0.0.1"), "49.36.1.2", "user ka likha 9.9.9.9 nahi chalta");
  assert.equal(pickIp("49.36.1.2, 172.70.1.1"), "49.36.1.2", "Cloudflare Worker -> visitor");
  assert.equal(pickIp("1.1.1.9, 49.36.1.2, 172.70.1.1"), "49.36.1.2");
  assert.equal(pickIp("49.36.1.2, 10.0.0.5"), "49.36.1.2");
  assert.equal(pickIp("2405:201:1::5, 2a06:98c1::1"), "2405:201:1::5");
  assert.equal(pickIp("", "::ffff:127.0.0.1"), "127.0.0.1");
  assert.equal(pickIp("junk, <x>", "::1"), "::1");
});
