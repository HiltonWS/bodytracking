import { useEffect, useMemo, useRef, useState } from "react";
import { MOVEMENTS, type FeedbackCue, type MovementId } from "@bodytracking/shared";
import { usePoseEngine } from "./hooks/usePoseEngine";

function groupLabel(id: string): string {
  return id.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function speakCue(cue: FeedbackCue): void {
  if (!("speechSynthesis" in window)) {
    return;
  }

  const utterance = new SpeechSynthesisUtterance(cue.message);
  utterance.rate = 1;
  utterance.pitch = cue.severity === "warning" ? 0.9 : 1.05;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export default function App() {
  const [movementId, setMovementId] = useState<MovementId>("push_up");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [sessionId] = useState(() => `session-${crypto.randomUUID().slice(0, 8)}`);

  const { videoRef, canvasRef, frame, isRunning, error, start, stop } = usePoseEngine(movementId, sessionId);
  const lastSpokenRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });

  const movementsByCategory = useMemo(() => {
    const categories = new Map<string, typeof MOVEMENTS>();
    for (const movement of MOVEMENTS) {
      const existing = categories.get(movement.category) ?? [];
      existing.push(movement);
      categories.set(movement.category, existing);
    }
    return categories;
  }, []);

  useEffect(() => {
    if (!voiceEnabled || !frame?.cues.length) {
      return;
    }

    const now = Date.now();
    const priorityCue = frame.cues.find((item) => item.severity === "warning") ?? frame.cues[0];
    if (
      priorityCue.message !== lastSpokenRef.current.text &&
      now - lastSpokenRef.current.at > 2500
    ) {
      speakCue(priorityCue);
      lastSpokenRef.current = { text: priorityCue.message, at: now };
    }
  }, [frame, voiceEnabled]);

  return (
    <div className="app-shell">
      <header className="hero">
        <h1>Body Tracking Coach</h1>
        <p>
          Real-time reps, posture checks, yoga alignment, and martial strike feedback using your
          laptop or mobile camera.
        </p>
      </header>

      <section className="controls card">
        <div>
          <label htmlFor="movement-select">Movement</label>
          <select
            id="movement-select"
            value={movementId}
            onChange={(event) => setMovementId(event.target.value as MovementId)}
          >
            {Array.from(movementsByCategory.entries()).map(([category, items]) => (
              <optgroup key={category} label={groupLabel(category)}>
                {items.map((movement) => (
                  <option value={movement.id} key={movement.id}>
                    {movement.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="session-info">
          <span>Session: {sessionId}</span>
          <label className="toggle">
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(event) => setVoiceEnabled(event.target.checked)}
            />
            Voice cues
          </label>
        </div>

        <div className="buttons">
          <button onClick={() => void start()} disabled={isRunning}>
            Start Camera
          </button>
          <button onClick={stop} disabled={!isRunning} className="secondary">
            Stop
          </button>
        </div>
      </section>

      <section className="workspace">
        <article className="viewer card">
          <div className="camera-frame">
            <video ref={videoRef} playsInline muted className="camera-video" />
            <canvas ref={canvasRef} className="pose-overlay" />
          </div>
          {error ? <p className="error">Camera error: {error}</p> : null}
        </article>

        <article className="metrics card">
          <h2>Live Metrics</h2>
          <div className="metric-grid">
            <div>
              <span>Reps</span>
              <strong>{frame?.totalReps ?? 0}</strong>
            </div>
            <div>
              <span>Form Score</span>
              <strong>{Math.round(frame?.formScore ?? 0)}%</strong>
            </div>
            <div>
              <span>Confidence</span>
              <strong>{Math.round((frame?.confidence ?? 0) * 100)}%</strong>
            </div>
          </div>

          <h3>Coaching Cues</h3>
          <ul className="cues">
            {(frame?.cues ?? []).slice(0, 4).map((item) => (
              <li key={item.message} className={item.severity}>
                {item.message}
              </li>
            ))}
            {!frame?.cues.length ? <li className="info">No cues yet. Start moving.</li> : null}
          </ul>
        </article>
      </section>
    </div>
  );
}
