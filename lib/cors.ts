/**
 * CORS for the OAuth Setup Agent browser extension. Only chrome-extension:// origins are allowed;
 * the site's own pages are same-origin and need no header.
 */
export function corsHeaders(origin: string | null): Record<string, string> {
  const h: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
  if (origin && /^chrome-extension:\/\/[a-z0-9]+$/i.test(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

export function withCors(res: Response, req: Request): Response {
  for (const [k, v] of Object.entries(corsHeaders(req.headers.get("origin")))) res.headers.set(k, v);
  return res;
}

export function preflight(req: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(req.headers.get("origin")) });
}

/** Wrap a route handler so every response it returns carries the CORS headers. */
export function cors<A extends unknown[]>(handler: (req: Request, ...rest: A) => Promise<Response>) {
  return async (req: Request, ...rest: A) => withCors(await handler(req, ...rest), req);
}
