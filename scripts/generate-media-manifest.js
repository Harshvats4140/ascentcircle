const fs = require('fs');
const path = require('path');

const publicRoot = path.join(__dirname, '..', 'public');
const assetRoot = path.join(publicRoot, 'assets');
const extensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.webp']);
const images = [];

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(absolutePath);
    else if (extensions.has(path.extname(entry.name).toLowerCase())) {
      images.push('/' + path.relative(publicRoot, absolutePath).replace(/\\/g, '/'));
    }
  }
}

collect(assetRoot);
images.sort((a, b) => a.localeCompare(b));
fs.writeFileSync(path.join(publicRoot, 'media-library.json'), JSON.stringify({ images }, null, 2) + '\n');
console.log(`Generated media-library.json with ${images.length} images.`);
