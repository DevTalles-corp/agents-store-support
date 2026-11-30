import { Agent, run } from "@openai/agents";
import z from "zod";
import { MODEL } from "../config.js";

export const ComplaintSummary = z.object({
  category: z.enum([
    "damaged_product",
    "wrong_product",
    "not_delivered",
    "other",
  ]),
  priority: z
    .enum(["low", "medium", "high"])
    .describe("high sí el cliente está muy molesto o hay dinero de por medio"),
  summary: z.string().describe("Una o dos oraciones para el equipo interno"),
  suggestedAction: z.string(),
  requestsRefund: z.boolean(),
});

export type ComplaintSummary = z.infer<typeof ComplaintSummary>;

const summaryAgent = new Agent({
  name: "Complaint Summary Agent",
  instructions:
    "Lee una conversación de soporte y generas un resumen para el equipo interno",
  model: MODEL,
  outputType: ComplaintSummary,
});

export async function summarizeConversartion(
  conversation: string,
): Promise<ComplaintSummary> {
  const result = await run(summaryAgent, conversation);
  if (!result.finalOutput) throw new Error("El agente no devolvió un resumen");

  return result.finalOutput;
}
