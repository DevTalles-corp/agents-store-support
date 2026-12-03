import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { StoreContext } from "../context.js";
import { findCustomer } from "../data/store.js";
import { streamReply } from "./chat.js";

type Variables = { context: StoreContext };

export const app = new Hono<{ Variables: Variables }>();

app.get("/api/health", (c) => c.json({ ok: true, message: "Hola Hono!" }));

app.use("/api/*", async (c, next) => {
  const customer = await findCustomer(c.req.header("x-customer-id") ?? "");
  if (!customer) return c.json({ error: "Cliente no identificado" }, 401);
  c.set("context", { customerId: customer.id, name: customer.name });
  await next();
});

app.post("/api/chat", async (c) => {
  const { message } = await c.req.json<{ message?: string }>();
  if (!message?.trim()) return c.json({ error: "El mensaje está vacío." }, 401);

  return streamReply(c, c.var.context, message.slice(0, 1000));
});

app.use("/*", serveStatic({ root: "./public" }));
