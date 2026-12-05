const test = require("node:test");
const assert = require("node:assert/strict");
const { createSessionUsage } = require("./helpers/synthetic-session-usage.cjs");

const first = "1".repeat(32);
const second = "2".repeat(32);
const foreground = { visible: true, active: true };

function fixture(options) {
  let time = 0;
  const usage = createSessionUsage({ now: () => time, ...options });
  return { ...usage, advance(seconds) { time += seconds * 1000; } };
}

test("40 s visible + 25 s background + 20 s visible counts 60 s", () => {
  const f = fixture({ permitted: true });
  f.openSession(first);
  let finish = f.observe(first, foreground);
  f.advance(40);
  finish();
  finish = f.observe(first, { visible: false, active: true });
  f.advance(25);
  finish();
  finish = f.observe(first, foreground);
  f.advance(20);
  finish();
  assert.deepEqual(f.summary(), { sessions: 1, activeMs: 60000 });
});

test("distinct sessions count once, including a visible idle session", () => {
  const f = fixture({ permitted: true });
  f.openSession(first);
  const finish = f.observe(first, foreground);
  f.advance(5);
  finish();
  f.openSession(first);
  f.openSession(second);
  const idle = f.observe(second, { visible: true, active: false });
  f.advance(8);
  idle();
  assert.deepEqual(f.summary(), { sessions: 2, activeMs: 5000 });
});

test("duplicate and partially overlapping intervals count their union", () => {
  const f = fixture({ permitted: true });
  f.openSession(first);
  const a = f.observe(first, foreground);
  const duplicate = f.observe(first, foreground);
  f.advance(10);
  const b = f.observe(first, foreground);
  f.advance(10);
  a();
  duplicate();
  f.advance(10);
  b();
  a();
  assert.deepEqual(f.summary(), { sessions: 1, activeMs: 30000 });
});

test("default permission records neither session nor time", () => {
  const f = fixture();
  f.openSession(first);
  const finish = f.observe(first, foreground);
  f.advance(40);
  finish();
  assert.deepEqual(f.summary(), { sessions: 0, activeMs: 0 });
});

test("granting consent does not backfill a session or its active time", () => {
  const f = fixture();
  f.openSession(first);
  const finishBeforeConsent = f.observe(first, foreground);
  f.advance(40);

  f.grantConsent();
  assert.deepEqual(f.summary(), { sessions: 0, activeMs: 0 });

  f.openSession(first);
  const finishAfterConsent = f.observe(first, foreground);
  f.advance(20);
  finishBeforeConsent();
  finishAfterConsent();
  assert.deepEqual(f.summary(), { sessions: 1, activeMs: 20000 });
});

test("revoking consent drops pending totals and stops new observations", () => {
  const f = fixture({ permitted: true });
  f.openSession(first);
  const completed = f.observe(first, foreground);
  f.advance(20);
  completed();
  assert.deepEqual(f.summary(), { sessions: 1, activeMs: 20000 });

  const inFlight = f.observe(first, foreground);
  f.revokeConsent();
  assert.deepEqual(f.summary(), { sessions: 0, activeMs: 0 });
  f.openSession(second);
  const afterRevocation = f.observe(second, foreground);
  f.advance(40);
  afterRevocation();
  assert.deepEqual(f.summary(), { sessions: 0, activeMs: 0 });

  f.grantConsent();
  f.openSession(first);
  inFlight();
  assert.deepEqual(f.summary(), { sessions: 1, activeMs: 0 });
});

test("foreground and background transitions at one clock tick add no time or session", () => {
  const f = fixture({ permitted: true });
  f.openSession(first);
  const before = f.observe(first, foreground);
  f.advance(5);
  before();

  const background = { visible: false, active: true };
  f.observe(first, background)();
  f.openSession(first);
  f.observe(first, foreground)();
  f.observe(first, background)();
  f.openSession(first);
  assert.deepEqual(f.summary(), { sessions: 1, activeMs: 5000 });

  const after = f.observe(first, foreground);
  f.advance(7);
  after();
  assert.deepEqual(f.summary(), { sessions: 1, activeMs: 12000 });
});
