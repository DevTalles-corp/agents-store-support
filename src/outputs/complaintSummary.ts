import z from "zod";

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

export type CompaintSummary = z.infer<typeof ComplaintSummary>;
