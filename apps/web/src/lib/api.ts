import type { EvaluationFrame } from "@bodytracking/shared";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

export async function publishFrame(sessionId: string, frame: EvaluationFrame): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ sessionId, frame })
    });
  } catch {
    // API is optional during local-only prototype mode.
  }
}
