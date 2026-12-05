import { MiddlewareHandler } from "hono";

export function rateLimitePerMinute(max: number): MiddlewareHandler {
  const counters = new Map<string, { count: number; since: number }>();

  return async (c, next) => {
    const key = c.req.header("x-customer-id") ?? "anonymous";
    const now = Date.now();
    const current = counters.get(key);
    if (!current || now - current.since > 60_000) {
      counters.set(key, { count: 1, since: now });
    } else if (++current.count > max) {
      return c.json(
        { error: "Demasiadas solicitudes. Espera un minuto." },
        429,
      );
    }
    await next();
  };
}
