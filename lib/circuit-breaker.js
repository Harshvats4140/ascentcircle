class CircuitOpenError extends Error {
  constructor(name, retryAfterSeconds) {
    super(`Circuit breaker "${name}" is OPEN.`);
    this.name = 'CircuitOpenError';
    this.code = 'CIRCUIT_OPEN';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

class CircuitBreaker {
  constructor(options = {}) {
    this.name = options.name || 'default';
    this.failureThreshold = Math.max(1, Number(options.failureThreshold) || 5);
    this.resetTimeoutMs = Math.max(1000, Number(options.resetTimeoutMs) || 30000);
    this.halfOpenMaxProbes = Math.max(1, Number(options.halfOpenMaxProbes) || 1);

    this.state = 'CLOSED';
    this.failureCount = 0;
    this.halfOpenProbes = 0;
    this.openedAt = null;
    this.totalSuccesses = 0;
    this.totalFailures = 0;
    this.totalRejected = 0;
    this.lastError = null;
  }

  _canAttempt() {
    if (this.state === 'CLOSED') return true;
    if (this.state === 'OPEN') {
      const elapsed = Date.now() - this.openedAt;
      if (elapsed >= this.resetTimeoutMs) {
        this.state = 'HALF_OPEN';
        this.halfOpenProbes = 0;
      } else {
        return false;
      }
    }
    if (this.state === 'HALF_OPEN') {
      if (this.halfOpenProbes < this.halfOpenMaxProbes) {
        this.halfOpenProbes += 1;
        return true;
      }
      return false;
    }
    return true;
  }

  _onSuccess() {
    this.totalSuccesses += 1;
    this.failureCount = 0;
    this.halfOpenProbes = 0;
    this.openedAt = null;
    this.lastError = null;
    this.state = 'CLOSED';
  }

  _onFailure(err) {
    this.totalFailures += 1;
    this.failureCount += 1;
    this.lastError = err?.message || 'Upstream failure';

    if (this.state === 'HALF_OPEN' || this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      this.openedAt = Date.now();
      this.halfOpenProbes = 0;
    }
  }

  async execute(fn) {
    if (!this._canAttempt()) {
      this.totalRejected += 1;
      const retryAfter = this.openedAt
        ? Math.max(1, Math.ceil((this.resetTimeoutMs - (Date.now() - this.openedAt)) / 1000))
        : Math.ceil(this.resetTimeoutMs / 1000);
      throw new CircuitOpenError(this.name, retryAfter);
    }

    try {
      const result = await fn();
      this._onSuccess();
      return result;
    } catch (err) {
      this._onFailure(err);
      throw err;
    }
  }

  reset() {
    this.state = 'CLOSED';
    this.failureCount = 0;
    this.halfOpenProbes = 0;
    this.openedAt = null;
    this.lastError = null;
  }

  getStatus() {
    if (this.state === 'OPEN' && this.openedAt && Date.now() - this.openedAt >= this.resetTimeoutMs) {
      this.state = 'HALF_OPEN';
      this.halfOpenProbes = 0;
    }
    return {
      name: this.name,
      state: this.state,
      failureCount: this.failureCount,
      failureThreshold: this.failureThreshold,
      resetTimeoutMs: this.resetTimeoutMs,
      totalSuccesses: this.totalSuccesses,
      totalFailures: this.totalFailures,
      totalRejected: this.totalRejected,
      lastError: this.lastError
    };
  }
}

module.exports = {
  CircuitBreaker,
  CircuitOpenError
};
