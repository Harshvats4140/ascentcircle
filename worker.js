const path = require('path');
require('dotenv').config();
const cache = require('./cache');
const jobQueue = require('./lib/job-queue');
const { registerDefaultJobs } = require('./lib/jobs');

const publicDir = path.join(__dirname, 'public');
const mediaTtl = Number(process.env.REDIS_MEDIA_TTL) || 300;
const pollMs = Number(process.env.WORKER_POLL_MS) || 400;

registerDefaultJobs({ publicDir, mediaTtl });
jobQueue.startWorkerLoop(pollMs);

console.log(`🛠️  Ascent Circle background job worker (PID ${process.pid}) running (poll=${pollMs}ms)`);

const shutdown = async () => {
  console.log('Shutting down job worker...');
  jobQueue.stopWorkerLoop();
  await cache.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
