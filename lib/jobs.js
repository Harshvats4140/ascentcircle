const fs = require('fs');
const path = require('path');
const cache = require('../cache');
const jobQueue = require('./job-queue');

const ALLOWED_MEDIA_EXTS = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.webp']);

async function scanPublicMedia(publicDir) {
  const assetRoot = path.join(publicDir, 'assets');
  const images = [];

  async function collect(dir) {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await collect(abs);
      } else if (ALLOWED_MEDIA_EXTS.has(path.extname(entry.name).toLowerCase())) {
        images.push('/' + path.relative(publicDir, abs).replace(/\\/g, '/'));
      }
    }
  }

  await collect(assetRoot);
  return images.sort((a, b) => a.localeCompare(b));
}

function registerDefaultJobs(options = {}) {
  const publicDir = options.publicDir || path.join(__dirname, '..', 'public');
  const mediaTtl = Number(options.mediaTtl) || 300;

  // Heavy I/O job: recursively scan media assets, write media-library.json, and warm Redis cache
  jobQueue.registerHandler('media:reindex', async (payload = {}) => {
    const images = await scanPublicMedia(publicDir);
    if (payload.writeManifest !== false) {
      await fs.promises.writeFile(
        path.join(publicDir, 'media-library.json'),
        JSON.stringify({ images }, null, 2) + '\n',
        'utf8'
      );
    }
    const backend = await cache.set('ac:media:list', images, mediaTtl);
    return {
      indexedCount: images.length,
      cacheBackend: backend
    };
  });

  // Heavy background job: pre-warm core cache keys
  jobQueue.registerHandler('cache:warmup', async () => {
    const images = await scanPublicMedia(publicDir);
    const backend = await cache.set('ac:media:list', images, mediaTtl);
    return {
      warmedKeys: ['ac:media:list'],
      itemCount: images.length,
      cacheBackend: backend
    };
  });
}

module.exports = {
  scanPublicMedia,
  registerDefaultJobs
};
