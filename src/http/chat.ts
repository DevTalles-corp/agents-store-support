import { stream } from "hono/streaming";
import { ChatEvent } from "./events.js";
import { FileSession } from "../memory/fileSession.js";
import {
  InputGuardrailTripwireTriggered,
  MaxTurnsExceededError,
  OutputGuardrailTripwireTriggered,
  run,
  withTrace,
} from "@openai/agents";
import { triageAgent } from "../agents/triage.js";
import { lastItems } from "../memory/historyWindow.js";
import { Context } from "hono";
import { StoreContext } from "../context.js";

export function streamReply(
  c: Context,
  context: StoreContext,
  message: string,
) {
  c.header("Content-Type", "application/x-ndjson; charset=utf-8");

  return stream(c, async (out) => {
    const send = (event: ChatEvent) => out.write(JSON.stringify(event) + "\n");
    const session = new FileSession(context.customerId);
    try {
      await withTrace(
        "Web Support",
        async () => {
          const result = await run(triageAgent, message, {
            stream: true,
            context,
            session,
            sessionInputCallback: lastItems(30),
            maxTurns: 10,
            signal: c.req.raw.signal,
          });

          for await (const event of result) {
            if (event.type === "agent_updated_stream_event") {
              await send({ type: "agent", name: event.agent.name });
            } else if (
              event.type === "run_item_stream_event" &&
              event.name === "tool_called"
            ) {
              const item = event.item;
              if (
                item.type === "tool_call_item" &&
                item.rawItem.type === "function_call"
              ) {
                await send({ type: "tool", name: item.rawItem.name });
              }
            } else if (
              event.type === "raw_model_stream_event" &&
              event.data.type === "output_text_delta"
            ) {
              await send({ type: "text", delta: event.data.delta });
            }
          }
          await result.completed;
        },
        { groupId: context.customerId, metadata: { channel: "web" } },
      );
    } catch (error) {
      if (error instanceof InputGuardrailTripwireTriggered) {
        const text =
          error.result.guardrail.name === "Card Number Guardrail"
            ? "Por seguridad, nunca compartas los datos de tu tarjeta en el chat."
            : "Solo puedo ayudarte con temas de la tienda.";
        await send({ type: "replace", text });
      } else if (error instanceof OutputGuardrailTripwireTriggered) {
        await send({
          type: "replace",
          text: "Déjame derivar tu caso a una persona del equipo para darte una respuesta exacta.",
        });
      } else if (error instanceof MaxTurnsExceededError) {
        await send({
          type: "replace",
          text: "Me enredé con tu consulta. ¿Puedes escribirla de otra forma?",
        });
      } else {
        console.error(error);
        await send({
          type: "replace",
          text: "Tuvimos un problema técnico. Intenta de nuevo en un momento.",
        });
      }
    }

    await send({ type: "done" });
  });
}

