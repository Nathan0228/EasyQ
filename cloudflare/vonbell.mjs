const routes = new Map([
  ["/api/vonbell/search", "GET"],
  ["/api/vonbell/signal", "GET"],
  ["/api/vonbell/notifications", "PUT"],
]);

function failure(error, status) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readWatchlist(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const buffer = new Uint8Array(4096);
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) return size ? buffer.subarray(0, size) : null;
    if (size + value.length > buffer.length) {
      await reader.cancel();
      return null;
    }
    buffer.set(value, size);
    size += value.length;
  }
}

export async function proxyVonbell(request, url, env) {
  const method = routes.get(url.pathname);
  if (!method) return failure("not_found", 404);

  const origin = request.headers.get("Origin");
  const allowed = (env.VONBELL_WEB_ORIGINS ?? "").split(",").map(value => value.trim());
  if (origin && origin !== url.origin && !allowed.includes(origin)) return failure("forbidden_origin", 403);
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    headers.set("Access-Control-Allow-Methods", `${method}, OPTIONS`);
    headers.set("Vary", "Origin");
  }
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

  function fail(error, status) {
    return Response.json({ error }, { status, headers });
  }

  if (request.method !== method) return fail("method_not_allowed", 405);
  if (!env.VONBELL_PROXY_TOKEN) return fail("service_not_configured", 503);

  const key = `${url.pathname}:${request.headers.get("CF-Connecting-IP") ?? "local"}`;
  const limiter = method === "PUT" ? env.VONBELL_WRITE_LIMIT : env.VONBELL_READ_LIMIT;
  if (!limiter) return fail("service_not_configured", 503);
  if (!(await limiter.limit({ key })).success) return fail("rate_limit", 429);

  let upstream;
  try {
    upstream = new URL(env.VONBELL_ORIGIN || env.API_ORIGIN);
    if (upstream.protocol !== "https:" || upstream.username || upstream.password || upstream.pathname !== "/"
      || upstream.search || upstream.hash || upstream.origin === url.origin) throw new Error("invalid VonBell origin");
  } catch {
    return fail("service_not_configured", 503);
  }
  upstream.pathname = url.pathname;
  upstream.search = url.search;

  const upstreamHeaders = new Headers({ Accept: "application/json", "X-VonBell-Proxy-Token": env.VONBELL_PROXY_TOKEN });
  let body;
  if (method === "PUT") {
    if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) return fail("invalid_watchlist", 415);
    body = await readWatchlist(request).catch(() => null);
    if (!body) return fail("invalid_watchlist", 400);
    upstreamHeaders.set("Content-Type", "application/json");
    upstreamHeaders.set("Authorization", request.headers.get("Authorization") ?? "");
  }

  const signal = AbortSignal.timeout(45000);
  try {
    const response = await fetch(upstream, {
      method, headers: upstreamHeaders, body,
      redirect: "manual", signal, cf: { cacheTtl: 0, cacheEverything: false },
    });
    if ((response.status >= 300 && response.status < 400) || !response.headers.get("Content-Type")?.startsWith("application/json")) {
      await response.body?.cancel();
      return fail("service_unavailable", 502);
    }
    headers.set("Content-Type", "application/json; charset=utf-8");
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return fail("service_unavailable", signal.aborted ? 504 : 502);
  }
}
