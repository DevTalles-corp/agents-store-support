import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { StoreContext } from "../context.js";
import { findCustomer } from "../data/store.js";
import { streamReply } from "./chat.js";
import { FileSession } from "../memory/fileSession.js";
import { toMessages } from "../memory/messages.js";
import { rateLimitePerMinute } from "./rateLimit.js";
import { createTemporalToken } from "./voice.js";

type Variables = { context: StoreContext };

export const app = new Hono<{ Variables: Variables }>();

app.get("/api/health", (c) => c.json({ ok: true, message: "Hola Hono!" }));

app.use("/api/*", async (c, next) => {
  const customer = await findCustomer(c.req.header("x-customer-id") ?? "");
  if (!customer) return c.json({ error: "Cliente no identificado" }, 401);
  c.set("context", { customerId: customer.id, name: customer.name });
  await next();
});

app.use("/api/chat", rateLimitePerMinute(20));

app.post("/api/chat", async (c) => {
  const { message } = await c.req.json<{ message?: string }>();
  if (!message?.trim()) return c.json({ error: "El mensaje está vacío." }, 401);

  return streamReply(c, c.var.context, message.slice(0, 1000));
});

app.get("/api/history", async (c) => {
  const items = await new FileSession(c.var.context.customerId).getItems();
  return c.json(toMessages(items));
});

app.use("/api/voice/*", rateLimitePerMinute(5));

app.post("/api/voice/token", async (c) =>
  c.json({ token: await createTemporalToken() }),
);

app.use("/*", serveStatic({ root: "./public" }));
