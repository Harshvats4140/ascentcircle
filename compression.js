const zlib = require('zlib');

const COMPRESSIBLE_CONTENT_TYPE = /^(?:text\/|application\/(?:json|javascript|ecmascript|xml|xhtml\+xml|manifest\+json|rss\+xml|atom\+xml|wasm)|image\/svg\+xml)/i;

function pickEncoding(acceptEncoding) {
  if (!acceptEncoding || typeof acceptEncoding !== 'string') return null;

  let brQ = -1;
  let gzipQ = -1;

  for (const part of acceptEncoding.split(',')) {
    const [rawName, ...params] = part.trim().toLowerCase().split(';');
    const name = rawName.trim();
    if (name !== 'br' && name !== 'gzip') continue;
    let q = 1;
    for (const param of params) {
      const [k, v] = param.trim().split('=');
      if (k === 'q' && v !== undefined) {
        const parsed = parseFloat(v);
        if (!Number.isNaN(parsed)) q = parsed;
      }
    }
    if (name === 'br') brQ = Math.max(brQ, q);
    if (name === 'gzip') gzipQ = Math.max(gzipQ, q);
  }

  if (brQ > 0 && brQ >= gzipQ) return 'br';
  if (gzipQ > 0) return 'gzip';
  return null;
}

function isCompressibleType(contentType) {
  if (!contentType) return false;
  return COMPRESSIBLE_CONTENT_TYPE.test(String(contentType).split(';')[0].trim());
}

function createCompressionMiddleware(options = {}) {
  const threshold = Number.isFinite(options.threshold) ? options.threshold : 512;
  const brotliQuality = Number.isFinite(options.brotliQuality) ? options.brotliQuality : 4;

  return function brotliCompression(req, res, next) {
    if (req.method === 'HEAD') return next();

    const encoding = pickEncoding(req.headers['accept-encoding']);
    if (!encoding) return next();

    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    const origOn = res.on.bind(res);

    let stream = null;
    let decided = false;
    let compress = false;
    const buffered = [];
    let bufferedLen = 0;

    function addVary() {
      const existing = res.getHeader('Vary');
      if (!existing) {
        res.setHeader('Vary', 'Accept-Encoding');
      } else if (!String(existing).toLowerCase().includes('accept-encoding')) {
        res.setHeader('Vary', `${existing}, Accept-Encoding`);
      }
    }

    function shouldCompress(totalBytes) {
      if (res.statusCode === 204 || res.statusCode === 304) return false;
      if (res.getHeader('Content-Encoding')) return false;
      const cacheControl = String(res.getHeader('Cache-Control') || '');
      if (/\bno-transform\b/i.test(cacheControl)) return false;
      const contentType = res.getHeader('Content-Type');
      if (!isCompressibleType(contentType)) return false;
      const contentLength = Number(res.getHeader('Content-Length'));
      const knownLength = Number.isFinite(contentLength) && contentLength > 0 ? contentLength : totalBytes;
      if (knownLength !== null && knownLength < threshold) return false;
      return true;
    }

    function startCompression() {
      decided = true;
      compress = true;
      addVary();
      res.removeHeader('Content-Length');
      res.setHeader('Content-Encoding', encoding);

      stream = encoding === 'br'
        ? zlib.createBrotliCompress({
            params: {
              [zlib.constants.BROTLI_PARAM_QUALITY]: brotliQuality
            }
          })
        : zlib.createGzip({ level: zlib.constants.Z_DEFAULT_COMPRESSION });

      stream.on('data', chunk => {
        if (!res.writableEnded) origWrite(chunk);
      });
      stream.on('end', () => {
        if (!res.writableEnded) origEnd();
      });
      stream.on('error', () => {
        if (!res.writableEnded) origEnd();
      });

      origOn('close', () => {
        if (stream && !stream.destroyed) stream.destroy();
      });

      for (const item of buffered) {
        stream.write(item.chunk, item.enc);
      }
      buffered.length = 0;
    }

    function passThrough() {
      decided = true;
      compress = false;
      for (const item of buffered) {
        origWrite(item.chunk, item.enc);
      }
      buffered.length = 0;
    }

    res.write = function write(chunk, enc, cb) {
      if (typeof enc === 'function') { cb = enc; enc = undefined; }
      if (!decided) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc || 'utf8');
        buffered.push({ chunk: buf, enc: undefined });
        bufferedLen += buf.length;
        if (bufferedLen >= threshold) {
          if (shouldCompress(bufferedLen)) {
            startCompression();
          } else {
            passThrough();
          }
        }
        if (cb) cb();
        return true;
      }
      if (compress && stream) return stream.write(chunk, enc, cb);
      return origWrite(chunk, enc, cb);
    };

    res.end = function end(chunk, enc, cb) {
      if (typeof chunk === 'function') { cb = chunk; chunk = undefined; enc = undefined; }
      else if (typeof enc === 'function') { cb = enc; enc = undefined; }

      if (chunk !== undefined && chunk !== null) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc || 'utf8');
        if (!decided) {
          buffered.push({ chunk: buf, enc: undefined });
          bufferedLen += buf.length;
        } else if (compress && stream) {
          stream.write(buf);
        } else {
          origWrite(buf);
        }
      }

      if (!decided) {
        if (shouldCompress(bufferedLen)) {
          startCompression();
        } else {
          passThrough();
        }
      }

      if (compress && stream) {
        if (cb) stream.once('end', cb);
        stream.end();
        return res;
      }
      return origEnd(undefined, undefined, cb);
    };

    next();
  };
}

module.exports = {
  createCompressionMiddleware,
  pickEncoding
};
