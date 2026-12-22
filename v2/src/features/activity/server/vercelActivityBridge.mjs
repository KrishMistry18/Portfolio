import { processActivityRequest } from './activityHandler.mjs';

export async function handleNodeActivity(req, res, options = {}) {
  const url = String(req.url ?? '');
  const forceRefresh = url.includes('refresh=1');
  const result = await processActivityRequest({
    method: req.method,
    headers: req.headers,
    env: options.env ?? process.env,
    fetcher: options.fetcher,
    cache: options.cache,
    forceRefresh,
  });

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
