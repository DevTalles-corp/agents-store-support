import { RealtimeAgent, RealtimeSession } from "@openai/agents/realtime";

const VOICE_MODEL = "gpt-realtime-2.1-mini";

const micButtom = document.querySelector<HTMLButtonElement>("#mic")!;
const customerSelect = document.querySelector<HTMLSelectElement>("#customer")!;

const agent = new RealtimeAgent({
  name: "Voice Assistant",
  instructions:
    "Eres el asistente de soporte de voz de una tienda online. Responde en español y en frases cortas. ",
});

let session: RealtimeSession | null = null;
