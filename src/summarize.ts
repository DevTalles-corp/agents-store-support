import { FileSession } from "./memory/fileSession.js";
import { toMessages } from "./memory/messages.js";
import { summarizeConversation } from "./outputs/complaintSummary.js";

const customerId = process.argv[2] ?? "C-001";

const items = await new FileSession(customerId).getItems();

const conversation = toMessages(items)
  .map(
    (message) =>
      `${message.role === "user" ? "Cliente" : "Asistente"}: ${message.text}`,
  )
  .join("\n");

const summary = await summarizeConversation(conversation);
console.log(summary);

if (summary.priority === "high") {
  console.log(`🚨 Avizar al equipo: reclamo de prioridad alta `);
}
