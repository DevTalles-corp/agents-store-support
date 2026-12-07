export const VOICE_MODEL = "gpt-realtime-2.1-mini";

export async function createTemporalToken(): Promise<string> {
  const response = await fetch(
    "https://api.openai.com/v1/realtime/client_secrets",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 600 },
        session: { type: "realtime", model: VOICE_MODEL },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(
      `OpenAI respondió ${response.status}: ${await response.text()}`,
    );
  }

  const data = (await response.json()) as { value: string };
  return data.value;
}
