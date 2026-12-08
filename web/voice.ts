import { RealtimeAgent, RealtimeSession } from "@openai/agents/realtime";
import { TONE } from "../src/shared/instructions";

const VOICE_STYLE = `${TONE} 
Estás hablando por voz.
Responde en una o dos frases, sin listas ni símbolos, y lee los precios con palabras. 
`;

const VOICE_MODEL = "gpt-realtime-2.1-mini";

const micButton = document.querySelector<HTMLButtonElement>("#mic")!;
const customerSelect = document.querySelector<HTMLSelectElement>("#customer")!;

const agent = new RealtimeAgent({
  name: "Voice Assistant",
  instructions:
    "Eres el asistente de soporte de voz de una tienda online. Responde en español y en frases cortas. ",
});

let session: RealtimeSession | null = null;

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
