# Body Tracking Coach

Production-oriented starter implementation for a web-based body tracking system that works with mobile or desktop cameras.

## What Is Implemented

- Web client with live camera feed and real-time pose skeleton overlay.
- On-device pose inference using MoveNet via TensorFlow.js.
- Initial evaluator engine for:
	- Exercise counting: push-up, jumping jack, crunch, squat, lunge.
	- Yoga posture scoring: plank, tree pose, warrior II, downward dog.
	- Martial movement counting: jab, front kick, roundhouse kick.
- Real-time coaching cues with optional browser voice feedback.
- Backend API for ingesting derived frame events and session summaries.
- Shared movement and event contracts package used by both apps.

## Project Structure

```
apps/
	api/        Fastify ingestion + session summary service
	web/        Vite + React real-time camera tracker UI
packages/
	shared/     Movement taxonomy and event interfaces
```

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Start API

```bash
npm run dev:api
```

API runs on `http://localhost:4000`.

### 3. Start Web App

In a second terminal:

```bash
npm run dev:web
```

Web app runs on `http://localhost:5173`.

## API Endpoints

- `GET /health`
- `POST /events` ingest per-frame evaluation events
- `GET /sessions/:sessionId/summary` return frame count, total reps, and average form score

## Notes About Accuracy

This is an implementation starting point, not a medically validated system.

- Current thresholds are heuristic and should be calibrated per movement.
- Camera angle, lighting, and full-body visibility strongly affect quality.
- For production quality, add trace-based benchmarks, per-device tuning, and larger validation datasets.

## Next Implementation Targets

- Add calibration wizard (distance, framing, lighting checks).
- Add persistence (PostgreSQL) for sessions and trends.
- Add deterministic evaluator tests from recorded landmark fixtures.
- Improve yoga and martial evaluators with side-aware and temporal smoothing logic.
