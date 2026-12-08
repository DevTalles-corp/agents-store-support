import { RealtimeAgent, RealtimeSession, tool } from "@openai/agents/realtime";
import { TONE } from "../src/shared/instructions";
import { GetOrderParams, searchProductsParams } from "../src/shared/schemas";
import z from "zod";

const VOICE_STYLE = `${TONE} 
Estás hablando por voz.
Responde en una o dos frases, sin listas ni símbolos, y lee los precios con palabras. 
`;

const VOICE_MODEL = "gpt-realtime-2.1-mini";

const micButton = document.querySelector<HTMLButtonElement>("#mic")!;
const customerSelect = document.querySelector<HTMLSelectElement>("#customer")!;

const agent = new RealtimeAgent({
  name: "Voice Assistant",
  instructions: VOICE_STYLE,
});

let session: RealtimeSession | null = null;

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-customer-id": customerSelect.value,
    },
  });
  if (!response.ok)
    return { error: `No se puedo completar (${response.status})` };

  return response.json();
}

const getOrderTool = tool({
  name: "get_order",
  description:
    "Devuelve el estado y la fecha estimada de un pedido del cliente actual.",
  parameters: GetOrderParams,
  execute: async ({ orderNumber }) =>
    api(`/api/orders/${encodeURIComponent(orderNumber)}`),
});

const listMyOrdersTool = tool({
  name: "list_my_orders",
  description: "Lista los pedidos del cliente actual.",
  parameters: z.object({}),
  execute: async () => api("/api/orders"),
});

const searchProductsTool = tool({
  name: "search_products",
  description:
    "Busca productos del catálogo por texto, categoría y precio máximo.",
  parameters: searchProductsParams,
  execute: async (filter) =>
    api("/api/products/search", {
      method: "POST",
      body: JSON.stringify(filter),
    }),
});

async function start() {
  micButton.disabled = true;
  const response = await fetch("/api/voice/token", {
    method: "POST",
    headers: { "x-customer-id": customerSelect.value },
  });
  const { token } = await response.json();
  if (!token) {
    micButton.disabled = false;
    alert("No se pudo iniciar la voz. Intente de nuevo.");
    return;
  }
  session = new RealtimeSession(agent, { model: VOICE_MODEL });
  await session.connect({ apiKey: token });
  micButton.classList.add("active");
  micButton.disabled = false;
}
function stop() {
  session?.close();
  session = null;
  micButton.classList.remove("active");
}

micButton.addEventListener("click", () => (session ? stop() : start()));
