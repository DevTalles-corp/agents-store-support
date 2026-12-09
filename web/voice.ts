import { RealtimeAgent, RealtimeSession, tool } from "@openai/agents/realtime";
import {
  ORDER_INTRUCTIONS,
  PRODUCTS_INSTRUCTIONS,
  TONE,
} from "../src/shared/instructions";
import { GetOrderParams, searchProductsParams } from "../src/shared/schemas";
import z from "zod";
import { TypeOf } from "zod/v3";

const VOICE_STYLE = `${TONE} 
Estás hablando por voz.
Responde en una o dos frases, sin listas ni símbolos, y lee los precios con palabras. 
`;

const VOICE_MODEL = "gpt-realtime-2.1-mini";

const micButton = document.querySelector<HTMLButtonElement>("#mic")!;
const customerSelect = document.querySelector<HTMLSelectElement>("#customer")!;

let session: RealtimeSession | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function createSession() {
  const newSession = new RealtimeSession(triageVoiceAgent, {
    model: VOICE_MODEL,
    workflowName: "Voice Support",
    groupId: customerSelect.value,
  });
  newSession.on("error", (event) => {
    console.error(`Error en la sesión de voz`, event.error);
    stop();
  });
  return newSession;
}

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

const ordersVoiceAgent = new RealtimeAgent({
  name: "Orders Agent",
  handoffDescription: "Estado de pedidos y fechas de entrega.",
  instructions: `${ORDER_INTRUCTIONS}\n${VOICE_STYLE}`,
  tools: [getOrderTool, listMyOrdersTool],
});

const productsVoiceAgent = new RealtimeAgent({
  name: "Products Agent",
  handoffDescription: "Dudas sobre productos, precios y stock.",
  instructions: `${PRODUCTS_INSTRUCTIONS}\n${VOICE_STYLE}`,
  tools: [searchProductsTool],
});

const triageVoiceAgent = new RealtimeAgent({
  name: "Triage Agent",
  instructions: `Eres el primer contacto del soporte por voz de la tienda.
Saluda brevemente y deriva al especialista adecuado: pedidos, productos.
Solo atiendes temas de la tienda.
${VOICE_STYLE}`,
  handoffs: [ordersVoiceAgent, productsVoiceAgent],
});

for (const specialist of [ordersVoiceAgent, productsVoiceAgent]) {
  specialist.handoffs = [triageVoiceAgent];
}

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
  session = createSession();
  await session.connect({ apiKey: token });
  micButton.classList.add("active");
  micButton.disabled = false;
  // Corte automático
  timer = setTimeout(stop, 5 * 60_000);
}
function stop() {
  clearTimeout(timer);
  session?.close();
  session = null;
  micButton.classList.remove("active");
}

micButton.addEventListener("click", () => (session ? stop() : start()));
