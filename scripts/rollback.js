#!/usr/bin/env node
/**
 * Automated Post-Deploy Verification & Rollback Gate for The Ascent Circle.
 * Probes /healthz, /readyz, and /api/media, checks error rate and p95 latency SLO,
 * and triggers an automated rollback if the release fails verification.
 */
const { spawnSync } = require('child_process');
const { percentile } = require('../lib/metrics');

async function verifyDeployment(options = {}) {
  const baseUrl = String(options.baseUrl || process.env.DEPLOY_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
  const maxP95Ms = Number(options.maxP95Ms ?? process.env.P95_LATENCY_SLO_MS) || 500;
  const maxErrorRate = Number(options.maxErrorRate ?? 5);
  const samples = Math.max(3, Number(options.samples) || 10);
  const fetchFn = options.fetch || global.fetch;

  const latencies = [];
  let errors = 0;
  const reasons = [];

  // 1. Liveness & readiness check
  for (const probe of ['/healthz', '/readyz']) {
    try {
      const res = await fetchFn(baseUrl + probe, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) {
        errors += 1;
        reasons.push(`${probe} returned HTTP ${res.status}`);
      } else {
        const body = await res.json();
        if (probe === '/readyz' && body.slo?.sloBreached) {
          reasons.push(`Server /readyz reports p95 SLO breached (${body.slo.p95Ms}ms > ${body.slo.p95SloMs}ms)`);
        }
      }
    } catch (err) {
      errors += 1;
      reasons.push(`${probe} unreachable: ${err.message}`);
    }
  }

  // 2. Sample API p95 latency and error rate
  for (let i = 0; i < samples; i++) {
    const t0 = process.hrtime.bigint();
    try {
      const res = await fetchFn(`${baseUrl}/api/media?page=1&limit=10`, { signal: AbortSignal.timeout(5000) });
      const durMs = Number(process.hrtime.bigint() - t0) / 1e6;
      latencies.push(durMs);
      if (res.status >= 500) errors += 1;
    } catch {
      errors += 1;
      latencies.push(5000);
    }
  }

  const sorted = latencies.slice().sort((a, b) => a - b);
  const p95Ms = percentile(sorted, 95);
  const errorRatePercent = Number(((errors / (samples + 2)) * 100).toFixed(2));

  if (p95Ms > maxP95Ms) {
    reasons.push(`Measured p95 latency ${p95Ms}ms exceeded SLO ${maxP95Ms}ms`);
  }
  if (errorRatePercent > maxErrorRate) {
    reasons.push(`Error rate ${errorRatePercent}% exceeded threshold ${maxErrorRate}%`);
  }

  const healthy = reasons.length === 0;
  let rolledBack = false;
  let rollbackDetail = null;

  if (!healthy && options.autoRollback !== false) {
    if (typeof options.onRollback === 'function') {
      rollbackDetail = await options.onRollback(reasons);
      rolledBack = true;
    } else if (options.previousRef || process.env.ROLLBACK_TARGET_REF) {
      const targetRef = options.previousRef || process.env.ROLLBACK_TARGET_REF;
      rollbackDetail = executeGitRollback(targetRef, { dryRun: Boolean(options.dryRun) });
      rolledBack = rollbackDetail.ok;
    }
  }

  return {
    healthy,
    p95Ms,
    maxP95Ms,
    errorRatePercent,
    reasons,
    rolledBack,
    rollbackDetail
  };
}

function executeGitRollback(targetRef, options = {}) {
  if (!/^[a-zA-Z0-9._/-]{4,64}$/.test(String(targetRef || ''))) {
    return { ok: false, error: 'Invalid rollback target reference.' };
  }
  if (options.dryRun) {
    return { ok: true, dryRun: true, targetRef };
  }
  const result = spawnSync('git', ['checkout', targetRef], { encoding: 'utf8' });
  return {
    ok: result.status === 0,
    targetRef,
    stdout: (result.stdout || '').trim(),
    stderr: (result.stderr || '').trim()
  };
}

if (require.main === module) {
  verifyDeployment({
    baseUrl: process.env.DEPLOY_BASE_URL || 'http://127.0.0.1:3000',
    dryRun: process.env.ROLLBACK_DRY_RUN === 'true'
  })
    .then(report => {
      console.log(JSON.stringify(report, null, 2));
      if (!report.healthy) process.exit(1);
    })
    .catch(err => {
      console.error('Deployment verification error:', err.message);
      process.exit(1);
    });
}

module.exports = {
  verifyDeployment,
  executeGitRollback
};
