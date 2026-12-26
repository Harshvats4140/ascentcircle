/**
 * Singleflight in-flight request coalescer.
 * Prevents duplicate concurrent upstream API calls or heavy disk/DB scans
 * under burst load ("thundering herd" protection).
 */
function createSingleflight() {
  const inflight = new Map();

  async function run(key, fn) {
    if (inflight.has(key)) {
      const result = await inflight.get(key);
      return { value: result, coalesced: true };
    }

    const promise = Promise.resolve().then(fn);
    inflight.set(key, promise);
    try {
      const value = await promise;
      return { value, coalesced: false };
    } finally {
      inflight.delete(key);
    }
  }

  function inFlightCount() {
    return inflight.size;
  }

  return { run, inFlightCount };
}

module.exports = { createSingleflight };
