import { processChatRequest } from './chatHandler.mjs';
import { MAX_BODY_BYTES, resolveClientIp } from './security.mjs';

function readIncomingStreamWithLimit(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    if (typeof req.body === 'string') {
      const bytes = Buffer.byteLength(req.body, 'utf8');
      resolve({ rawBodyText: req.body, bodyTooLarge: bytes > maxBytes });
      return;
    }
    if (req.body && typeof req.body === 'object') {
      const serialized = JSON.stringify(req.body);
      const bytes = Buffer.byteLength(serialized, 'utf8');
      resolve({ rawBodyText: serialized, bodyTooLarge: bytes > maxBytes });
      return;
    }

    const contentLengthHeader = Number(req.headers?.['content-length'] ?? 0);
    if (Number.isFinite(contentLengthHeader) && contentLengthHeader > maxBytes) {
      resolve({ rawBodyText: '', bodyTooLarge: true });
      return;
    }

    let total = 0;
    let tooLarge = false;
    const chunks = [];

    req.on('data', (chunk) => {
      if (tooLarge) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      resolve({
        rawBodyText: tooLarge ? '' : Buffer.concat(chunks).toString('utf8'),
        bodyTooLarge: tooLarge,
      });
    });
    req.on('error', reject);
  });
}

export async function handleNodeChat(req, res, options = {}) {
  const { rawBodyText, bodyTooLarge } = await readIncomingStreamWithLimit(req, MAX_BODY_BYTES);
  const result = await processChatRequest({
    method: req.method,
    headers: req.headers,
    rawBodyText,
    bodyTooLarge,
    clientIp: resolveClientIp(req, options.env ?? process.env),
    dataset: options.dataset,
    env: options.env ?? process.env,
    fetcher: options.fetcher,
    rateLimiter: options.rateLimiter,
  });

  if (result.telemetry && process.env.NODE_ENV !== 'test') {
    console.info(JSON.stringify(result.telemetry));
  }

  for (const [k, v] of Object.entries(result.headers)) {
    res.setHeader(k, v);
  }
  res.statusCode = result.status;
  if (result.body === null) {
    res.end();
  } else {
    res.end(JSON.stringify(result.body));
  }
}
