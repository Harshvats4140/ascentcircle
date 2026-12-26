const cluster = require('cluster');
const os = require('os');
require('dotenv').config();

const configuredWorkers = Number.parseInt(process.env.WEB_CONCURRENCY, 10);
const workerCount = Number.isFinite(configuredWorkers) && configuredWorkers > 0
  ? configuredWorkers
  : Math.max(2, os.cpus().length);

if (cluster.isPrimary) {
  let shuttingDown = false;
  console.log(`⚡ Ascent Circle primary (PID ${process.pid}) spawning ${workerCount} stateless HTTP workers...`);

  for (let i = 0; i < workerCount; i++) {
    cluster.fork();
  }

  cluster.on('exit', (worker, code, signal) => {
    if (shuttingDown) return;
    console.warn(`Worker ${worker.process.pid} exited (code=${code}, signal=${signal}); spawning replacement...`);
    cluster.fork();
  });

  const gracefulShutdown = () => {
    shuttingDown = true;
    for (const worker of Object.values(cluster.workers)) {
      worker.kill('SIGTERM');
    }
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
} else {
  const app = require('./server');
  const PORT = process.env.PORT || 3000;
  const server = app.listen(PORT, () => {
    console.log(`🚀 Stateless cluster worker (PID ${process.pid}) listening on port ${PORT}`);
  });

  const shutdown = async () => {
    await app.closeCache();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
