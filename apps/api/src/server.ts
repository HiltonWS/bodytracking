import Fastify from "fastify";
import cors from "@fastify/cors";
import { z } from "zod";
import type { EvaluationFrame, SessionEvent } from "@bodytracking/shared";

const frameSchema = z.object({
  movementId: z.string(),
  confidence: z.number().min(0).max(1),
  repDelta: z.number().int(),
  totalReps: z.number().int().min(0),
  formScore: z.number().min(0).max(100),
  cues: z.array(
    z.object({
      message: z.string(),
      severity: z.enum(["info", "warning"])
    })
  ),
  timestamp: z.number()
});

const eventSchema = z.object({
  sessionId: z.string().min(3),
  userId: z.string().optional(),
  frame: frameSchema
});

const app = Fastify({ logger: true });
await app.register(cors, { origin: true });

const sessionFrames = new Map<string, EvaluationFrame[]>();

app.get("/health", async () => ({ ok: true, service: "bodytracking-api" }));

app.post("/events", async (request, reply) => {
  const parsed = eventSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: parsed.error.flatten() });
  }

  const payload = parsed.data as SessionEvent;
  const existing = sessionFrames.get(payload.sessionId) ?? [];
  existing.push(payload.frame);
  sessionFrames.set(payload.sessionId, existing);

  return { accepted: true, sessionId: payload.sessionId, size: existing.length };
});

app.get("/sessions/:sessionId/summary", async (request, reply) => {
  const params = z.object({ sessionId: z.string() }).safeParse(request.params);
  if (!params.success) {
    return reply.status(400).send({ error: "invalid session id" });
  }

  const frames = sessionFrames.get(params.data.sessionId) ?? [];
  const reps = frames.reduce((sum, frame) => sum + frame.repDelta, 0);
  const avgFormScore = frames.length
    ? frames.reduce((sum, frame) => sum + frame.formScore, 0) / frames.length
    : 0;

  return {
    sessionId: params.data.sessionId,
    frames: frames.length,
    reps,
    avgFormScore: Number(avgFormScore.toFixed(2))
  };
});

const port = Number(process.env.PORT ?? 4000);
app.listen({ host: "0.0.0.0", port }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
