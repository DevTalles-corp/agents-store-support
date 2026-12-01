import { Usage } from "@openai/agents";

const INPUT_PRICE = 0.2;
const OUTPUT_PRICE = 1.2;

export function costUSD(usage: Usage): number {
  return (
    (usage.inputTokens * INPUT_PRICE + usage.outputTokens * OUTPUT_PRICE) /
    1_000_000
  );
}

