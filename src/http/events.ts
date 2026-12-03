export type ChatEvent =
  | { type: "agent"; name: string }
  | { type: "tool"; name: string }
  | { type: "text"; delta: string }
  | { type: "approval"; tool: string; args: string }
  | { type: "replace"; name: string }
  | { type: "done" };
