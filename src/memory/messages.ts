import { AgentInputItem } from "@openai/agents";

export interface VisibleMessage {
  role: "user" | "assistant";
  text: string;
}
function extractText(item: AgentInputItem): string {
  if (!("content" in item)) return "";
  if (typeof item.content === "string") return item.content;
  if (!Array.isArray(item.content)) return "";
  return item.content
    .map((part) =>
      "text" in part && typeof part.text === "string" ? part.text : "",
    )
    .join("");
}

export function toMessages(items: AgentInputItem[]): VisibleMessage[] {
  return items.flatMap((item): VisibleMessage[] => {
    if (item.type !== undefined && item.type !== "message") return [];
    if (
      !("role" in item) ||
      (item.role !== "user" && item.role !== "assistant")
    )
      return [];
    const text = extractText(item);
    return text ? [{ role: item.role, text }] : [];
  });
}
