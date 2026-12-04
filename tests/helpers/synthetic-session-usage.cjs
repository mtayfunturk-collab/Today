// Local observations before conversion to the public usage-event schema.
function createSessionUsage({ now, permitted = false }) {
  const sessions = new Map();

  function grantConsent() {
    permitted = true;
  }

  function revokeConsent() {
    permitted = false;
    sessions.clear();
  }

  function openSession(id) {
    if (!permitted) return;
    if (!sessions.has(id)) sessions.set(id, []);
  }

  function observe(id, { visible, active }) {
    const intervals = sessions.get(id);
    if (!intervals || !visible || !active) return () => {};
    const start = now();
    let closed = false;
    return function finish() {
      if (closed || sessions.get(id) !== intervals) return;
      const end = now();
      if (end < start) throw new RangeError("Expected a monotonic clock");
      intervals.push([start, end]);
      closed = true;
    };
  }

  function summary() {
    let activeMs = 0;
    for (const intervals of sessions.values()) {
      let coveredUntil = -Infinity;
      for (const [start, end] of intervals.slice().sort(([a], [b]) => a - b)) {
        activeMs += Math.max(0, end - Math.max(start, coveredUntil));
        coveredUntil = Math.max(coveredUntil, end);
      }
    }
    return { sessions: sessions.size, activeMs };
  }

  return { grantConsent, revokeConsent, openSession, observe, summary };
}

module.exports = { createSessionUsage };
